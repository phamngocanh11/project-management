import { createSlice, type PayloadAction } from "@reduxjs/toolkit"
import type { AuthState, User } from "../types"

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
}

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setUser: (state, action: PayloadAction<User>) => {
      state.user = action.payload
      state.isAuthenticated = true
    },
    setToken: (state, action: PayloadAction<string>) => {
      state.token = action.payload
    },
    logout: (state) => {
      state.user = null
      state.token = undefined
      state.isAuthenticated = false
    },
  },
})

export const { setUser, setToken, logout } = authSlice.actions
export default authSlice.reducer
