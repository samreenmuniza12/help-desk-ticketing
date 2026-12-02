import { Schema, model, type HydratedDocument, type Types } from "mongoose";

export interface IComment {
  ticket: Types.ObjectId;
  author: Types.ObjectId;
  body: string;
  createdAt: Date;
  updatedAt: Date;
}

const commentSchema = new Schema<IComment>(
  {
    ticket: { type: Schema.Types.ObjectId, ref: "Ticket", required: true, index: true },
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    body: { type: String, required: true, trim: true, maxlength: 2000 },
  },
  { timestamps: true },
);

export const Comment = model<IComment>("Comment", commentSchema);
export type CommentDoc = HydratedDocument<IComment>;
