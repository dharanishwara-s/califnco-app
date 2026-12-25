import RazorpayCheckout, {
  type RazorpaySuccessResponse,
} from "react-native-razorpay";

export async function openRazorpayCheckout(params: {
  keyId: string;
  razorpayOrderId: string;
  amountPaise: number;
  orderId: string;
  userName: string;
  userEmail: string;
  userPhone: string;
}): Promise<RazorpaySuccessResponse> {
  return RazorpayCheckout.open({
    name: "Califnco Water Purifiers",
    description: `Payment for ${params.orderId}`,
    key: params.keyId,
    amount: params.amountPaise,
    currency: "INR",
    order_id: params.razorpayOrderId,
    prefill: {
      name: params.userName,
      email: params.userEmail,
      contact: params.userPhone,
    },
    theme: {
      color: "#0284c7",
    },
  });
}
