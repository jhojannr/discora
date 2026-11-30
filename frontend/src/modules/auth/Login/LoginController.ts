import { ref } from "vue";
import { startDiscogsLogin } from "../../../services/Api/Providers/Auth/AuthProvider";

const LoginController = () => {
  const loading = ref(false);
  const error = ref("");
  const login = async () => {
    loading.value = true;
    error.value = "";
    try {
      await startDiscogsLogin();
    } catch {
      error.value =
        "No se pudo iniciar la conexión con Discogs. Verifica que el backend esté activo en el puerto 3000.";
      loading.value = false;
    }
  };
  return { loading, error, login };
};
export default LoginController;
