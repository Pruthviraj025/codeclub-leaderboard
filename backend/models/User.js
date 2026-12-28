const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true,
        trim: true
    },

    usn: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        uppercase: true,
        match: [/^01FE(?!00)\d{2}[BMR](CS|EC|CI|ME|CV|EE|AR|BT)(?!000)\d{3}$/, 'Invalid USN format (expected e.g. 01FE24BCS229)']
    },

    email: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true
    },

    passwordHash: {
        type: String,
        required: function () {
            return !this.googleId;
        },
        default: null
    },

    googleId: {
        type: String,
        default: null,
        index: true
    },

    authProvider: {
        type: String,
        enum: ["local", "google"],
        default: "local"
    },


    resetOtpHash: {
        type: String,
        default: null
    },

    resetOtpExpiry: {
        type: Date,
        default: null
    },

    resetOtpAttempts: {
        type: Number,
        default: 0
    },

    role: {
        type: String,
        enum: ["user", "admin"],
        default: "user"
    },

    isActive: {
        type: Boolean,
        default: true,
        index: true
    },


    cfHandle: {
        type: String,
        default: null,
        trim: true
    },

    cfConnected: {
        type: Boolean,
        default: false,
        index: true
    },

    cfConnectedAt: {
        type: Date,
        default: null
    },

    cfVerification: {

        method: {
            type: String,
            default: "compile_error"
        },

        verificationCode: {
            type: String,
            default: null
        },

        verifiedAt: {
            type: Date,
            default: null
        }

    },

    cfVerificationRequestedAt: {
        type: Date,
        default: null
    },

    lastCheckedSubmissionId: {
        type: Number,
        default: null
    },


    lcUsername: {
        type: String,
        default: null,
        trim: true
    },

    lcConnected: {
        type: Boolean,
        default: false,
        index: true
    },

    lcConnectedAt: {
        type: Date,
        default: null
    },

    lcLastSubmissionTimestamp: {
        type: Number,
        default: 0
    },

    lcVerification: {

        verificationCode: {
            type: String,
            default: null
        },

        requestedAt: {
            type: Date,
            default: null
        },

        verifiedAt: {
            type: Date,
            default: null
        }

    },

    ccHandle: {
        type: String,
        default: null,
        trim: true
    },

    ccConnected: {
        type: Boolean,
        default: false,
        index: true
    },

    ccConnectedAt: {
        type: Date,
        default: null
    },

    ccVerification: {
        method: {
            type: String,
            default: "compile_error"
        },
        verifiedAt: {
            type: Date,
            default: null
        }
    },

    ccVerificationRequestedAt: {
        type: Date,
        default: null
    },

    lastCheckedCcSubmissionId: {
        type: String,
        default: null
    },

    atcoderHandle: {
        type: String,
        default: null,
        trim: true
    },

    atcoderConnected: {
        type: Boolean,
        default: false,
        index: true
    },

    atcoderConnectedAt: {
        type: Date,
        default: null
    },

    atcoderVerification: {
        method: {
            type: String,
            default: "affiliation"
        },
        verificationCode: {
            type: String,
            default: null
        },
        verifiedAt: {
            type: Date,
            default: null
        }
    },

    atcoderVerificationRequestedAt: {
        type: Date,
        default: null
    },

    lastCheckedAtcoderSubmissionId: {
        type: Number,
        default: null
    },

    lastRefreshAt: {
        type: Date,
        default: null
    },

    lastCfRefreshAt: {
        type: Date,
        default: null
    },

    lastLcRefreshAt: {
        type: Date,
        default: null
    },

    lastCcRefreshAt: {
        type: Date,
        default: null
    },

    lastAtcoderRefreshAt: {
        type: Date,
        default: null
    },

    tufUsername: {
        type: String,
        default: null,
        trim: true
    },

    tufTotalSolved: {
        type: Number,
        default: null
    },

    createdAt: {
        type: Date,
        default: Date.now
    }

},
{
    versionKey: false
});


UserSchema.index({
    cfConnected: 1,
    isActive: 1
});

UserSchema.index({
    lcConnected: 1,
    isActive: 1
});

UserSchema.index({
    ccConnected: 1,
    isActive: 1
});

UserSchema.index({
    atcoderConnected: 1,
    isActive: 1
});

UserSchema.index({
    role: 1
});

module.exports = mongoose.model(
    "User",
    UserSchema
);
