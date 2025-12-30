import { useSelector, useDispatch } from "react-redux"
import type { RootState, AppDispatch } from "../store"
import { setUser, setToken, logout } from "../store/authSlice"
import type { User } from "../types"

export const useAuth = () => {
  const dispatch = useDispatch<AppDispatch>()
  const auth = useSelector((state: RootState) => state.auth)

  const login = (user: User, token: string) => {
    dispatch(setUser(user))
    dispatch(setToken(token))
    localStorage.setItem("token", token)
  }

  const logout_user = () => {
    dispatch(logout())
    localStorage.removeItem("token")
  }

  return {
    ...auth,
    login,
    logout: logout_user,
  }
}
