import { NextRequest, NextResponse } from "next/server";
import { getDefaultOrganization } from "@/lib/db";
import { createCheckoutSession, isStripeConfigured } from "@/lib/stripe";

export async function POST(request: NextRequest) {
  if (!isStripeConfigured()) {
    return NextResponse.json({ error: "Stripe is not configured." }, { status: 503 });
  }

  const org = await getDefaultOrganization();
  if (!org) {
    return NextResponse.json({ error: "No organization configured." }, { status: 503 });
  }

  const origin = request.nextUrl.origin;
  try {
    const checkout = await createCheckoutSession({
      orgId: org.id,
      orgName: org.name,
      customerEmail: "",
      plan: "pro",
      successUrl: `${origin}/admin/billing?success=1`,
      cancelUrl: `${origin}/admin/billing?canceled=1`,
    });
    return NextResponse.json({ url: checkout.url });
  } catch (error) {
    console.error("Checkout failed", error);
    return NextResponse.json({ error: "Failed to create checkout session." }, { status: 500 });
  }
}
