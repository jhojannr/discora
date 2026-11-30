import axios from "axios";
import { appConfig } from "../../config/app";
export const httpClient = axios.create({
  baseURL: appConfig.apiBaseUrl,
  withCredentials: true,
  headers: { "Content-Type": "application/json" }
});
