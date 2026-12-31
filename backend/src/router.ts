import { Router, type Response } from "express";
import { validate } from "./middleware/validate";
import { orderSchema } from "./schemas/orderSchema";
import { slotSchema } from "./schemas/slotSchema";
import { userSchema } from "./schemas/userSchema";
import { verifySchema } from "./schemas/verifySchema";
import { getAvailableSlots } from "./services/slotService";
import { createOrder, verifyOtp } from "./services/orderService";
import { createUser } from "./services/userService";

const router = Router();

/** Services set `status` only when something failed. */
function send(res: Response, result: { success: boolean; status?: number }) {
  res.status(result.status ?? 200).json(result);
}

router.get("/slots", validate(slotSchema, "query"), async (req, res) => {
  res.json({ days: await getAvailableSlots(req.query.timezone as string) });
});

router.post("/orders", validate(orderSchema, "body"), async (req, res) => {
  send(res, await createOrder(req.body));
});

router.post(
  "/orders/verify",
  validate(verifySchema, "body"),
  async (req, res) => {
    send(res, await verifyOtp(req.body));
  },
);

router.post("/users", validate(userSchema, "body"), async (req, res) => {
  send(res, await createUser(req.body));
});

export default router;
