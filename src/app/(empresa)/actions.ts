"use server";
import { revalidatePath } from "next/cache";
import { requireCompanyUser } from "@/lib/auth";
import { repo } from "@/lib/repo";

export async function markViewed(capsuleId: string) {
  const user = await requireCompanyUser();
  await repo.markViewed(user.userId, capsuleId);
  revalidatePath(`/capsula/${capsuleId}`);
}
