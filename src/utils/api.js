// utils/api.js
import axios from "axios";

const API = axios.create({
  baseURL: "https://bouncelessemail.com/api",
  withCredentials: true,
});

export default API;
