import { createHash } from "node:crypto";
import { BRANDS } from "@/config/catalog";
import type { GiftCardSupplier, MockScenario, PurchaseResult, SupplierProduct } from "@/adapters/types";

interface StoredOrder {
  ref: string;
  status: "succeeded" | "pending" | "failed";
  code?: string;
  pin?: string;
  costCents: number;
  readyAt: number;
  failure?: { retryable: boolean; reason: string };
}

const drills = new Map<string, MockScenario>();
const stockOut = new Set<string>();

export function setSupplierDrill(supplierId: string, idempotencyKey: string, scenario: MockScenario): void {
  drills.set(`${supplierId}:${idempotencyKey}`, scenario);
}

export function setSupplierStockOut(ref: string, out: boolean): void {
  if (out) stockOut.add(ref);
  else stockOut.delete(ref);
}

export function resetSupplierDrills(): void {
  drills.clear();
  stockOut.clear();
}

function codeFor(supplierId: string, idempotencyKey: string): { code: string; pin: string } {
  const digest = createHash("sha256").update(`${supplierId}:${idempotencyKey}`).digest();
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let body = "";
  for (let index = 0; index < 8; index += 1) body += alphabet[digest[index]! % alphabet.length];
  const pin = String(1000 + (digest[8]! % 9000));
  return { code: `MOCK-${body.slice(0, 4)}-${body.slice(4)}`, pin };
}

function toResult(order: StoredOrder): PurchaseResult {
  if (order.status === "failed") {
    return { status: "failed", supplierOrderRef: order.ref, failure: order.failure, costCents: order.costCents };
  }
  if (order.status === "pending" && Date.now() < order.readyAt) {
    return { status: "pending", supplierOrderRef: order.ref, costCents: order.costCents };
  }
  return {
    status: "succeeded",
    supplierOrderRef: order.ref,
    costCents: order.costCents,
    card: {
      code: order.code ?? "",
      pin: order.pin,
      instructions: "MOCK card. This is not a real gift card.",
      isMock: true,
    },
  };
}

export function createMockSupplier(id: "mock-primary" | "mock-secondary"): GiftCardSupplier {
  const orders = new Map<string, StoredOrder>();
  const prefix = id === "mock-primary" ? "mock-primary" : "mock-secondary";

  const products = (): SupplierProduct[] =>
    BRANDS.map((brand) => ({
      ref: `${prefix}:${brand.slug}`,
      brandHint: brand.displayName,
      denominations: [2500, 5000, 10000],
      inStock: !stockOut.has(`${prefix}:${brand.slug}`),
      costBpsOverFace: 0,
    }));

  return {
    id,
    async listProducts() {
      return products();
    },
    async checkStock(ref, faceCents) {
      const known = products().find((product) => product.ref === ref);
      const allowed = Boolean(known?.denominations.includes(faceCents));
      const inStock = Boolean(known?.inStock) && allowed;
      return { inStock, costCents: faceCents };
    },
    async purchase(req) {
      const scenario = drills.get(`${id}:${req.idempotencyKey}`) ?? "ok";
      const existing = orders.get(req.idempotencyKey);
      if (existing && (scenario === "duplicate_submit" || scenario === "timeout_then_success" || existing.status === "succeeded")) {
        return toResult(existing);
      }
      const issued = codeFor(id, req.idempotencyKey);
      const record: StoredOrder = {
        ref: `${prefix}_order_${issued.code.slice(-4)}`,
        status: "succeeded",
        code: issued.code,
        pin: issued.pin,
        costCents: req.faceCents,
        readyAt: Date.now(),
      };
      if (scenario === "slow") {
        record.status = "pending";
        record.readyAt = Date.now() + 1500;
      }
      if (scenario === "primary_fails" || scenario === "both_fail" || scenario === "out_of_stock") {
        record.status = "failed";
        record.failure = { retryable: false, reason: scenario };
        delete record.code;
      }
      orders.set(req.idempotencyKey, record);
      if (scenario === "timeout_then_success") {
        record.status = "succeeded";
        throw new Error("supplier_timeout");
      }
      return toResult(record);
    },
    async findByIdempotencyKey(key) {
      const order = orders.get(key);
      return order ? toResult(order) : null;
    },
    async getOrder(ref) {
      const order = [...orders.values()].find((item) => item.ref === ref);
      if (!order) throw new Error("unknown_supplier_order");
      if (order.status === "pending" && Date.now() >= order.readyAt) order.status = "succeeded";
      return toResult(order);
    },
    async balance() {
      return { availableCents: 50_000_00 };
    },
  };
}

let primary: GiftCardSupplier | undefined;
let secondary: GiftCardSupplier | undefined;

export function mockPrimary(): GiftCardSupplier {
  primary ??= createMockSupplier("mock-primary");
  return primary;
}

export function mockSecondary(): GiftCardSupplier {
  secondary ??= createMockSupplier("mock-secondary");
  return secondary;
}
