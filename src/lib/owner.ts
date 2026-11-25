/**
 * Display name of the person this VOLTA OS install belongs to (music credits, the "Awaiting …" column, notes written
 * into actions.md). Set NEXT_PUBLIC_VOLTA_OWNER_NAME in .env.local; it is read at build time, so rebuild after changing it.
 */
export const OWNER_NAME = process.env.NEXT_PUBLIC_VOLTA_OWNER_NAME?.trim() || 'Owner';
