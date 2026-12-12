import { createClient } from "@supabase/supabase-js";
import { parse, type Resume } from "./library";
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const client = url && key ? createClient(url, key) : null;
const table = () => client!.from("folio_resumes");
export async function loadCloud(id?: string) {
  const query = table()
    .select("id,content,updated_at,revision")
    .order("updated_at", { ascending: false });
  const { data, error } = await (id ? query.eq("id", id) : query);
  if (error) throw error;
  return data.map((r) => ({
    id: r.id,
    d: parse(r.content),
    revision: r.revision,
    updated: Date.parse(r.updated_at),
  }));
}
export async function upload(d: Resume) {
  const { error } = await table().insert({ content: d });
  if (error) throw error;
}
export async function sync(id: string, d: Resume, revision: number) {
  const { error, data } = await table()
    .update({
      content: d,
      revision: revision + 1,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("revision", revision)
    .select("revision")
    .maybeSingle();
  if (error || !data)
    throw Error("Cloud save failed. Back up your work before reloading.");
  return data.revision;
}
export async function deleteCloud(id: string, revision: number) {
  const { error } = await table()
    .delete()
    .eq("id", id)
    .eq("revision", revision)
    .select("id")
    .single();
  if (error) throw error;
}
