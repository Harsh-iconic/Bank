const mongoose = require("mongoose");

const ledgerSchema = new mongoose.Schema({
    account: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "account",
        required: [true, "Ledger entry must be associated with an account"],
        index: true,
        immutable: true          // the enetry never delete and modified
    },
    amount: {
        type: Number,
        required: [true, "Amount is required for creating a ledger entry"],
        immutable: true  
    },
    transaction: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "transaction", 
        required: [true, "Ledger entry must be associated with a transaction"],
        index: true,
        immutable: true 
    },
    type: {
        type: String,   
        enum: {
            values: ["DEBIT", "CREDIT"],
            message: "Type must be either DEBIT or CREDIT",
        },
        required: [true, "Type is required for creating a ledger entry"],
        immutable: true
    }
})    

function preventLedegerModification() {
    throw new Error("Ledger entries are immutable and cannot be modified or deleted");
}

ledgerSchema.pre("findOneAndUpdate", preventLedegerModification);
ledgerSchema.pre("updateOne", preventLedegerModification);
ledgerSchema.pre("deleteOne", preventLedegerModification);
ledgerSchema.pre("deleteMany", preventLedegerModification);
ledgerSchema.pre("remove", preventLedegerModification);
ledgerSchema.pre("updateMany", preventLedegerModification);
ledgerSchema.pre("findOneAndDelete", preventLedegerModification);
ledgerSchema.pre("findOneAndReplace", preventLedegerModification);

const ledgerModel = mongoose.model("ledger", ledgerSchema);

module.exports = ledgerModel;