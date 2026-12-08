
import mongoose, { HydratedDocument } from "mongoose";
import { AccountStatusEnum, GENDER_ENUM, ProviderEnum, ROLE_ENUM } from "../../common/enum";
import { IUser } from "../../common/interface";

const userschema = new mongoose.Schema<IUser>(
    {
        firstName: {
            type: String,
            minLength: 2,
            maxLength: 25,
            required: true,
        },

        lastName: {
            type: String,
            minLength: 2,
            maxLength: 25,
            required: true,
        },

        email: {
            type: String,
            unique: true,
            required: true,
        },

        password: {
            type: String,
            required: function (this) {
                return this.provider == ProviderEnum.SYSTEM
            },
        },

        phone: String,
        DOB: Date,
        confirmEmail: Date,
        image: String,
        coverImage: [String],
        friends: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

        gender: {
            type: Number,
            enum: [GENDER_ENUM.MALE, GENDER_ENUM.FEMALE],
            default: GENDER_ENUM.MALE,
        },

        role: {
            type: Number,
            enum: [ROLE_ENUM.USER, ROLE_ENUM.ADMIN],
            default: ROLE_ENUM.USER,
        },

        provider: {
            type: String,
            enum: Object.values(ProviderEnum),
            default: ProviderEnum.SYSTEM,
        },

        changeCredentialsTime: {
            type: Date,
            default: null,
        },
        status: { type: Number, enum: AccountStatusEnum, default: AccountStatusEnum.ACTIVE },
        changeStatusAt: Date,
    },
    {
        timestamps: true,
        toObject: { virtuals: true },
        toJSON: { virtuals: true },
        strict: true,
        strictQuery: true,
        autoIndex: true,
    }
);

userschema.virtual("username")
    .set(function (value: string) {
        const [firstName, ...lastNameParts] =
            value?.trim().split(/\s+/) || [];

        this.set({
            firstName,
            lastName: lastNameParts.join(" "),
        });
    })
    .get(function () {
        return `${this.firstName} ${this.lastName}`;
    });

userschema.pre(["findOne", "find", "countDocuments"], function () {
    const query = this.getFilter();
    if (query.paranoid != false) this.setQuery({ ...query, status: { $ne: AccountStatusEnum.ARCHIVE } });
})

userschema.pre(["updateOne", "updateMany", "findOneAndUpdate"], function () {
    const query = this.getFilter();
    const update = this.getUpdate() as HUser
    if (update.status == AccountStatusEnum.ACTIVE) {
        this.setQuery({ ...query, status: { $eq: AccountStatusEnum.ARCHIVE } });
    } else if (update.status == AccountStatusEnum.ARCHIVE) {
        this.setQuery({ ...query, status: { $ne: AccountStatusEnum.ARCHIVE } });
    }
    if (!update.status && query.paranoid != false) {
        this.setQuery({ ...query, status: { $ne: AccountStatusEnum.ARCHIVE } });
    }

    this.setUpdate({
        ...this.getUpdate(),
        ...(update.status ? { changeStatusAt: new Date() } : {})
    })
})

userschema.pre(["deleteOne", "deleteMany", "findOneAndDelete"], function () {
    const query = this.getFilter();

    if (!query.force) {
        this.setQuery({ ...query, status: { $eq: AccountStatusEnum.ARCHIVE } });
    }
})

export const UserModel =
    mongoose.models.User ||
    mongoose.model<IUser>("User", userschema);

    export type HUser =  HydratedDocument<IUser>