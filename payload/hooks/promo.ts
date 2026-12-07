import { ValidationError, type GlobalBeforeChangeHook, type PayloadRequest } from "payload";
import { isRealISODate } from "./editorial";

function invalid(message: string, path: string, req: PayloadRequest): never {
  throw new ValidationError({
    global: "featuredPromo",
    errors: [{ message, path }],
    req,
  });
}

/** Al publicar la promo, `endsAt` tiene que ser una fecha AAAA-MM-DD real. */
export const enforcePromoRules: GlobalBeforeChangeHook = ({ data, originalDoc, req }) => {
  if (req.context?.skipEditorialValidation) return data;

  const merged = { ...(originalDoc ?? {}), ...(data ?? {}) } as Record<string, unknown>;

  if (Object.prototype.hasOwnProperty.call(merged, "endsAt")) {
    const endsAt = merged.endsAt;
    if (typeof endsAt !== "string" || !isRealISODate(endsAt)) {
      invalid("La fecha de fin tiene que ser AAAA-MM-DD válida.", "endsAt", req);
    }
  }

  return data;
};
