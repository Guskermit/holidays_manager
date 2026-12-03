"use server";

/**
 * Password recovery server action.
 *
 * Flow:
 * 1. Employee goes to /auth/recovery (link from the login page)
 * 2. Employee enters their email, the shared recovery token and the new password
 * 3. System verifies the token and updates the password
 */

import { createClient } from "@/lib/supabase/server";

/** Shared recovery token provided manually to employees */
const RECOVERY_TOKEN =
  "MeHeOlvidadoMiPassWordPeroLoApuntareBienParaQueNoMePaseMas";

/**
 * Verify the recovery token and update the password.
 */
export async function resetPassword(params: {
  email: string;
  token: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<{ success?: boolean; error?: string }> {
  const { email, token, newPassword, confirmPassword } = params;

  // 1. Validate passwords
  if (newPassword !== confirmPassword) {
    return { error: "Las contraseñas no coinciden." };
  }

  if (newPassword.length < 6) {
    return { error: "La contraseña debe tener al menos 6 caracteres." };
  }

  // 2. Validate token
  if (token.trim() !== RECOVERY_TOKEN) {
    return { error: "Token de recuperación no válido." };
  }

  const supabase = await createClient();

  // 3. Find the employee by email
  const { data: employee, error: empError } = await supabase
    .from("employees")
    .select("id, user_id")
    .ilike("email", email.trim())
    .single();

  if (empError || !employee) {
    return { error: "No se encontró ninguna cuenta con ese email." };
  }

  if (!employee.user_id) {
    return { error: "Esta cuenta no tiene un usuario asociado." };
  }

  // 4. Update the password via the SECURITY DEFINER function
  const { error: updateError } = await supabase.rpc("update_user_password", {
    p_user_id: employee.user_id,
    p_new_password: newPassword,
  });

  if (updateError) {
    return { error: "Error al actualizar la contraseña." };
  }

  return { success: true };
}
