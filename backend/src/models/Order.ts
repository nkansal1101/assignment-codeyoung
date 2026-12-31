import { Document, Schema, Types, model } from "mongoose";
import { OrderStatus } from "../utils/enums";

export interface IOrder extends Document {
  mentor_id: Types.ObjectId;
  user_id?: Types.ObjectId;
  booking_date: string;
  slot: string;
  status: OrderStatus;
  class_link: string | null;
  created_at: Date;
  updated_at: Date;
}

const OrderSchema = new Schema<IOrder>(
  {
    mentor_id: { type: Schema.Types.ObjectId, required: true },
    user_id: { type: Schema.Types.ObjectId },
    booking_date: { type: String, required: true },
    slot: { type: String, required: true },
    status: { type: String, required: true },
    class_link: { type: String, default: null },
    created_at: { type: Date, default: Date.now },
    updated_at: { type: Date, default: Date.now },
  },
  { collection: "orders", versionKey: false },
);

OrderSchema.index({ mentor_id: 1, booking_date: 1 });
OrderSchema.index({ user_id: 1 });
OrderSchema.index(
  { created_at: 1 },
  { partialFilterExpression: { status: OrderStatus.PENDING } },
);

export const Order = model<IOrder>("Order", OrderSchema);
