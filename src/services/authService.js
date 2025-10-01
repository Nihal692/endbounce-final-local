import axios from "axios";

const API = axios.create({
  baseURL: "https://bouncelessemail.com/api",
  withCredentials: true, // important for session cookies
});

// ✅ LOGIN
export const loginUser = async (email, password) => {
  const response = await API.post("/auth/login", { email, password });

  const data = response.data;

  if (data.requires2FA) {
    localStorage.setItem(
      "pendingUser",
      JSON.stringify({
        id: data.userId,
        email: data.email,
        method: data.method,
      })
    );
    return {
      requires2FA: true,
      userId: data.userId,
      email: data.email,
      method: data.method,
    };
  }

  const user = data.user;
  if (!user || !user.id)
    throw new Error("Unexpected error: User info not returned");

  const total = user.total_credits ?? 0;
  const used = user.used_credits ?? 0;

  const userData = {
    id: user.id,
    email: user.email,
    firstName: user.first_name,
    lastName: user.last_name,
    role: user.role,
    credits: {
      total,
      used,
      remaining: total - used,
    },
  };

  localStorage.setItem("user", JSON.stringify(userData));
  return { user: userData };
};

export const signupUser = async (data) => {
  const response = await API.post("/auth/signup", data);
  return response.data;
};

export const getCredits = async (userId) => {
  const response = await fetch(
    `https://bouncelessemail.com/api/credits/${userId}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    }
  );

  if (!response.ok) throw new Error("Failed to fetch credits");
  return response.json();
};

export const sendForgotPasswordOtp = async (email) => {
  const res = await API.post("/auth/forgot-password/send-otp", { email });
  return res.data;
};

export const verifyForgotPasswordOtp = async (email, otp) => {
  const res = await API.post("/auth/forgot-password/verify-otp", {
    email,
    otp,
  });
  return res.data;
};

export const resetPassword = async (email, newPassword) => {
  const res = await API.post("/auth/forgot-password/reset", {
    email,
    newPassword,
  });
  return res.data;
};
