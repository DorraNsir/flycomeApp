import { z } from 'zod';

const requiredText = (message: string, max = 100) =>
  z.string(message).trim().min(1, message).max(max, `${max} caractères maximum`);

/** Fields of the repairer sign-up form (REP-01). The patente photo is sent next to them. */
export const registrationSchema = z.object({
  lastName: requiredText('Saisissez votre nom'),
  firstName: requiredText('Saisissez votre prénom'),
  shopName: requiredText('Saisissez le nom de votre boutique'),
  email: z
    .string('Saisissez votre e-mail')
    .trim()
    .toLowerCase()
    .max(254, '254 caractères maximum')
    .pipe(z.email('E-mail invalide')),
  whatsapp: z
    .string('Saisissez votre numéro WhatsApp')
    .transform((value) => value.replace(/\s/g, ''))
    .pipe(z.string().regex(/^\d{8}$/, 'Le numéro doit comporter 8 chiffres')),
  address: z
    .string("Saisissez l'adresse de votre boutique")
    .trim()
    .min(5, "Saisissez l'adresse complète de votre boutique")
    .max(300, '300 caractères maximum'),
  boutiqueId: requiredText('Choisissez votre boutique Flycom'),
});

export const loginSchema = z.object({
  identifier: requiredText('Saisissez votre identifiant').transform((value) => value.toUpperCase()),
  password: z
    .string('Saisissez votre mot de passe')
    .trim()
    .min(1, 'Saisissez votre mot de passe')
    .max(200, '200 caractères maximum'),
});

export type Registration = z.output<typeof registrationSchema>;
export type LoginRequest = z.output<typeof loginSchema>;

/** Multipart field that carries the optional patente photo. */
export const PATENTE_FIELD = 'patente';
export const PATENTE_MAX_BYTES = 5 * 1024 * 1024;

/** One of the Flycom shops. */
export interface Boutique {
  id: string;
  name: string;
}

export interface RepairerAccount {
  role: 'REPAIRER';
  id: string;
  identifier: string;
  firstName: string;
  lastName: string;
  shopName: string;
  email: string;
  whatsapp: string;
  address: string;
  boutique: Boutique;
}

export type StaffRole = 'SUPER_ADMIN' | 'BOUTIQUE_ADMIN';

/** Someone who works for Flycom. */
export interface StaffAccount {
  role: StaffRole;
  id: string;
  identifier: string;
  firstName: string;
  lastName: string;
  /** The only shop this person sees. Null for a super admin, who sees them all. */
  boutique: Boutique | null;
}

export type Account = RepairerAccount | StaffAccount;

export interface LoginResponse {
  token: string;
  account: Account;
}

export type FieldErrors = Record<string, string>;

/** Body of an error response. `message` is in French and can be shown to the user. */
export interface ApiErrorBody {
  message: string;
  fieldErrors?: FieldErrors;
}

/** First error message of each invalid field. */
export function toFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    errors[issue.path.join('.')] ??= issue.message;
  }
  return errors;
}
