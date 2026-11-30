import { defineBoot } from "#q-app";
import { VueQueryPlugin, QueryClient } from "@tanstack/vue-query";
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      retry: 1
    }
  }
});
export { queryClient };
export default defineBoot(({ app }) => {
  app.use(VueQueryPlugin, { queryClient });
});
