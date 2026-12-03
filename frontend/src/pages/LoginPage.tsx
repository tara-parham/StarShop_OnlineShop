import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "../components/ui/Button";
import { useAuth } from "../context/AuthContext";
import { useNavigate, useSearchParams } from "react-router-dom";

export function LoginPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState("");
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.SubmitEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const user = await login(email, password, isLogin ? undefined : name);
      navigate(searchParams.get("redirect") === "checkout" ? "/checkout" : user.role === "admin" ? "/admin" : "/dashboard");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="surface w-full max-w-md sm:p-8">
        <h2 className="section-heading text-center mb-8">
          {isLogin ? "Sign In!" : "Create an Account"}
        </h2>
        {error && (
          <p role="alert" className="mb-4 text-red-600">
            {error}
          </p>
        )}
        <form onSubmit={handleSubmit} className="space-y-5">
          {!isLogin && (
            <div>
              <label htmlFor="login-name" className="field-label">Full name</label>
              <input
                id="login-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Please enter your Full Name"
                className="field-input"
              />
            </div>
          )}

          <div>
            <label htmlFor="login-email" className="field-label">Email</label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Please enter your email"
              className="field-input"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="field-label">Password</label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                minLength={8}
                maxLength={128}
                autoComplete={isLogin ? "current-password" : "new-password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Please enter your chosen password"
                className="field-input pr-12"
              />
              <Button
                type="button"
                variant="icon"
                size="sm"
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-controls="login-password"
                className="absolute right-1 top-1/2 -translate-y-1/2"
                onClick={() => setShowPassword((visible) => !visible)}
              >
                {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </Button>
            </div>
          </div>

          <Button disabled={busy} type="submit" className="w-full mt-2">
            {busy ? "Please wait…" : isLogin ? "Sign In" : "Sign Up"}
          </Button>
        </form>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3 border-t border-gray-100 pt-6 text-center text-sm text-gray-500 dark:border-slate-800 dark:text-slate-400">
          {isLogin ? "Don't have an account?" : "Already have an account?"}
          <Button
            variant="outline"
            size="sm"
            type="button"
            onClick={() => {
              setIsLogin(!isLogin);
              setShowPassword(false);
            }}
          >
            {isLogin ? "Sign Up" : "Sign In"}
          </Button>
        </div>
      </div>
    </div>
  );
}
