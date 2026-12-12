import { supabase } from "./supabaseClient";

export type ContactInput = {
  name: string;
  email: string;
  subject: string;
  message: string;
};

export type ContactMessage = ContactInput & {
  id: string;
  received_at: string;
  handled_at: string | null;
};

export async function submitContact(
  input: ContactInput,
): Promise<{ reference: string }> {
  const { data, error } = await supabase.rpc("submit_contact", {
    p_name: input.name.trim(),
    p_email: input.email.trim(),
    p_subject: input.subject.trim(),
    p_message: input.message.trim(),
  });
  if (error) throw error;
  if (typeof data !== "string")
    throw new Error("PC: The message could not be received.");
  return { reference: data };
}

export async function fetchContactInbox(): Promise<ContactMessage[]> {
  const { data, error } = await supabase
    .from("contact_messages")
    .select("id,name,email,subject,message,received_at,handled_at")
    .order("received_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(100);
  if (error) throw error;
  return data ?? [];
}

export async function markContactHandled(id: string): Promise<void> {
  const { error } = await supabase.rpc("mark_contact_handled", { p_id: id });
  if (error) throw error;
}
