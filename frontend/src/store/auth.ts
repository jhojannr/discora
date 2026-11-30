import { defineStore } from "pinia";
import { ref } from "vue";
import { httpClient } from "../services/Api/HttpClient";

let verifiedSession: { userId: string; verifiedAt: number } | null = null;

export const useAuthStore = defineStore("auth", () => {
  const userId = ref<string | null>(localStorage.getItem("discora_user_id"));
  const clear = () => {
    userId.value = null;
    localStorage.removeItem("discora_user_id");
    verifiedSession = null;
  };

  const verifySession = async (force = false): Promise<boolean> => {
    if (
      !force &&
      verifiedSession &&
      verifiedSession.userId === userId.value &&
      Date.now() - verifiedSession.verifiedAt < 60_000
    ) {
      return true;
    }

    try {
      const { data } = await httpClient.get<{ userId: string }>("/discogs/me");
      if (!data.userId) throw new Error("La sesión no contiene un usuario.");
      userId.value = data.userId;
      localStorage.setItem("discora_user_id", data.userId);
      verifiedSession = { userId: data.userId, verifiedAt: Date.now() };
      return true;
    } catch {
      clear();
      return false;
    }
  };

  return { userId, clear, verifySession };
});
