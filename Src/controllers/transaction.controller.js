const transactionModel = require("../models/transaction.model");
const ledgerModel = require("../models/ledger.model");
const accountModel = require("../models/account.model");
const emailService = require("../services/email.service");


/**
 * - Create a new transaction
 * The 10-STEP TRANSFER FLOW:
    * 1. Validate the request body to ensure all required fields are present and valid. 
    * 2. Validate the idempotency key to prevent duplicate transactions.
    * 3. check account status of both from and to accounts to ensure they are ACTIVE.
    * 4. Derive sender balance from ledger entries and check if sufficient funds are available in the from account.
    * 5. create a transaction with status PENDING.
    * 6. Create a DEBIT ledger entry for the from account and a CREDIT ledger entry for the to account.
    * 7. create a CREDIT ledger entry for the to account.
    * 8. mark the transaction as COMPLETED.
    * 9. commit mongodb session
    * 10. send email notification to both sender and receiver about the transaction status.
 */

async function createTransaction(req, res) {
    

    /**
     * 1. Validate the request body to ensure all required fields are present and valid.
     */

    const { fromAccount, toAccount, amount, idempotencyKey } = req.body;

    if (!fromAccount || !toAccount || !amount || !idempotencyKey) {
        return res.status(400).json({
            message: "All fields (fromAccount, toAccount, amount, idempotencyKey) are required",
        
        });
    }

    const fromUserAccount = await accountModel.findOne({
        _id: fromAccount,
    });

    const toUserAccount = await accountModel.findOne({
        _id: toAccount,
    });

    if (!fromUserAccount || !toUserAccount) {
        return res.status(404).json({
            message: "Both fromAccount and toAccount must be valid accounts",
            
        });
    }

    /**
     * 2. Validate the idempotency key to prevent duplicate transactions.
     */


    const isTransactionAlreadyExists = await transactionModel.findOne({
        idempotencyKey: idempotencyKey
    });

    if (isTransactionAlreadyExists) {
        if (isTransactionAlreadyExists.status === "COMPLETED") {
            return res.status(200).json({
                message: "Transaction already processed",
                transaction: isTransactionAlreadyExists
            });
        }
        if (isTransactionAlreadyExists.status === "PENDING") {
            return res.status(202).json({
                message: "Transaction is still being processed",
                transaction: isTransactionAlreadyExists
            });
        }
        if (isTransactionAlreadyExists.status === "FAILED") {
            return res.status(409).json({
                message: "Previous transaction attempt failed with this idempotency key. Please try again with a new key.",
                transaction: isTransactionAlreadyExists
            });
        }
        if (isTransactionAlreadyExists.status === "REVERSED") {
            return res.status(409).json({
                message: "Previous transaction attempt with this idempotency key was reversed. Please try again with a new key.",
                transaction: isTransactionAlreadyExists
            });
        }   
    }

    /**
     * 3. check account status of both from and to accounts to ensure they are ACTIVE.
     */
    if (fromUserAccount.status !== "ACTIVE" || toUserAccount.status !== "ACTIVE") {
        return res.status(400).json({
            message: "Both fromAccount and toAccount must be ACTIVE to process the transaction",        
        });
    }   

    /**
     * 4. Derive sender balance from ledger entries and check if sufficient funds are available in the from account.
     */

    const balance = await fromUserAccount.getBalance();

    if (balance < amount) {
        return res.status(400).json({
            message: "Insufficient funds in the fromAccount to process the transaction",
        });
    }

    let transaction;
    try {
    /**
     * 5. create a transaction with status PENDING. 
     */
     
    const session = await transactionModel.startSession();
    session.startTransaction();

     transaction = (await transactionModel.create([{
        fromAccount,
        toAccount,
        amount,
        idempotencyKey,
        status: "PENDING"
  } ], { session }))[0];

    /**
     * 6. Create a DEBIT ledger entry for the from account and a CREDIT ledger entry for the to account.
     */
    const debitLedgerEntry = await ledgerModel.create([{
        account: fromAccount,
        type: "DEBIT",
        amount,
        transaction: transaction._id
    }], { session });   

    /**
     * 7. create a CREDIT ledger entry for the to account.
     */

    await (() => {
        return new Promise((resolve) => setTimeout(resolve, 15 * 1000));
     })();
    
    const creditLedgerEntry = await ledgerModel.create([{
        account: toAccount,
        type: "CREDIT",
        amount,
        transaction: transaction._id
    }], { session });

    /**
     * 8. mark the transaction as COMPLETED.
     */

    // trqansaction.status = "COMPLETED";
    // await transaction.save({ session });  

    await transactionModel.findOneAndUpdate(
        { _id: transaction._id },
        {status: "COMPLETED" },
        {session}
    );

    /**
     * 9. commit mongodb session
     */

    await session.commitTransaction();
    session.endSession();
} catch (error) {
    return res.status(500).json({
        message: "transaction is Pending due to some error. Please try again later."
        
    });
}

    /**
     * 10. send email notification to both sender and receiver about the transaction status.
     */
       
    await emailService.sendTransactionEmail(req.user.email, req.user.name, amount, toUserAccount._id);

    return res.status(201).json({
        message: "Transaction processed successfully",
        transaction: transaction
    });

}
    
async function createinitialFundsTransaction(req,res){
    const { toAccount, amount, idempotencyKey } = req.body;

    if (!toAccount || !amount || !idempotencyKey) {
        return res.status(400).json({
            message: "All fields (toAccount, amount, idempotencyKey) are required",
        });
    }

    // Implementation for creating initial funds transaction
    const toUserAccount = await accountModel.findOne({
        _id: toAccount,
    });
    if (!toUserAccount) {
        return res.status(400).json({
            message: "Invalid toAccount"
        });
    }

    const fromUserAccount = await accountModel.findOne({
        user: req.user._id
    });

    if (!fromUserAccount) {
        return res.status(404).json({
            message: "System account not found for the user"
        });
    }

    const existingTransaction = await transactionModel.findOne({
        idempotencyKey: idempotencyKey
    });

    if (existingTransaction) {
        if (existingTransaction.status === "COMPLETED") {
            return res.status(200).json({
                message: "Initial funds transaction already processed",
                transaction: existingTransaction
            });
        }
        if (existingTransaction.status === "PENDING") {
            return res.status(202).json({
                message: "Initial funds transaction is still being processed",
                transaction: existingTransaction
            });
        }
        if (existingTransaction.status === "FAILED") {
            return res.status(409).json({
                message: "Previous initial funds transaction attempt failed with this idempotency key. Please try again with a new key.",
                transaction: existingTransaction
            });
        }
        if (existingTransaction.status === "REVERSED") {
            return res.status(409).json({
                message: "Previous initial funds transaction with this idempotency key was reversed. Please try again with a new key.",
                transaction: existingTransaction
            });
        }
    }

    const session = await transactionModel.startSession();
    session.startTransaction(); 

    const transaction =  new transactionModel({
        fromAccount: fromUserAccount._id,
        toAccount,
        amount,
        idempotencyKey,
        status: "PENDING"
    });

    const debitLedgerEntry = await ledgerModel.create([{
        account: fromUserAccount._id,
        type: "DEBIT",
        amount: amount,
        transaction: transaction._id
    }], { session });

    const creditLedgerEntry = await ledgerModel.create([{
        account: toAccount,
        type: "CREDIT",
        amount: amount,
        transaction: transaction._id
    }], { session });

    transaction.status = "COMPLETED";
    await transaction.save({ session });

    await session.commitTransaction();
    session.endSession();

    return res.status(201).json({
        message: "Initial funds transaction completed lly",
        transaction: transaction
    });
}

module.exports = {
    createTransaction,
    // createTransactionController: createTransaction,
    createinitialFundsTransaction
}
 
