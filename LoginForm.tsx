import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { Eye, EyeOff, Sparkles, Shield, Zap, Sprout } from 'lucide-react';
import Logo from '../Logo';
import { useAuth } from '../../contexts/AuthContext';

const schema = yup.object({
  email: yup.string().email('Invalid email').required('Email is required'),
  password: yup.string().min(6, 'Password must be at least 6 characters').required('Password is required'),
});

type FormData = yup.InferType<typeof schema>;

interface LoginFormProps {
  onToggleMode: () => void;
  onForgotPassword: () => void;
}

const LoginForm: React.FC<LoginFormProps> = ({ onToggleMode, onForgotPassword }) => {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login, isDemoMode } = useAuth();

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue
  } = useForm<FormData>({
    resolver: yupResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    console.log('📝 Login form submitted with:', data.email);
    try {
      await login(data.email, data.password);
      console.log('✅ Login function completed successfully');
      // Success handling will be done by auth state change
    } catch (error) {
      console.error('❌ Login form error:', error);
      // Error toast is handled in the auth context
    } finally {
      console.log('🏁 Login form loading complete');
      setLoading(false);
    }
  };

  const fillDemoCredentials = () => {
    setValue('email', 'admin@eliteharvest.com');
    setValue('password', 'demo123');
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-r from-emerald-400 to-green-500 rounded-full mix-blend-multiply filter blur-xl opacity-60 animate-blob floating"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-r from-sky-400 to-blue-500 rounded-full mix-blend-multiply filter blur-xl opacity-60 animate-blob floating" style={{ animationDelay: '2s' }}></div>
        <div className="absolute top-40 left-40 w-80 h-80 bg-gradient-to-r from-teal-400 to-cyan-500 rounded-full mix-blend-multiply filter blur-xl opacity-60 animate-blob floating" style={{ animationDelay: '4s' }}></div>
      </div>

      <div className="relative z-10 w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-12 bounce-in">
          <div className="flex justify-center mb-8">
            <Logo size="xl" showText={false} variant="white" className="floating" />
          </div>
          <h1 className="text-5xl font-bold gradient-text-primary mb-2">Elite Harvest</h1>
          <p className="text-emerald-300 text-xs mt-1 font-medium tracking-wide">ROOTED RIGHT. PICKED WITH PRIDE</p>
          <p className="text-white/80 text-lg mt-3">Smart Farm Management System</p>
          
          {isDemoMode && (
            <div className="mt-6 p-4 rounded-xl bg-white/10 backdrop-blur-sm border border-white/20 hover-lift">
              <div className="flex items-center justify-center space-x-2 mb-3">
                <div className="w-3 h-3 bg-blue-400 rounded-full animate-pulse"></div>
                <span className="text-blue-200 font-medium text-sm">Demo Mode Active</span>
                <Sparkles className="h-4 w-4 text-blue-400" />
              </div>
              <button
                type="button"
                onClick={fillDemoCredentials}
                className="text-xs text-blue-300 hover:text-blue-200 underline transition-colors"
              >
                Click to fill demo credentials
              </button>
            </div>
          )}
        </div>

        {/* Login Form */}
        <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-8 shadow-2xl slide-up">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-white font-medium mb-2 text-sm">
                Email Address
              </label>
              <input
                {...register('email')}
                type="email"
                className="w-full px-4 py-3 bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl text-white placeholder-white/60 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-300"
                placeholder="Enter your email"
              />
              {errors.email && (
                <p className="mt-2 text-red-400 text-sm">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-white font-medium mb-2 text-sm">
                Password
              </label>
              <div className="relative">
                <input
                  {...register('password')}
                  type={showPassword ? 'text' : 'password'}
                  className="w-full px-4 py-3 pr-12 bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl text-white placeholder-white/60 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-300"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-white/60 hover:text-white transition-colors"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-2 text-red-400 text-sm">{errors.password.message}</p>
              )}
            </div>

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={onForgotPassword}
                className="text-xs text-white/70 hover:text-white transition-colors"
              >
                Forgot your password?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-emerald-500 to-green-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-300 flex items-center justify-center space-x-3 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <Shield className="h-5 w-5" />
                  <span>Sign in</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-8 text-center">
            <button
              type="button"
              onClick={onToggleMode}
              className="text-white/70 hover:text-white transition-colors"
            >
              Don't have an account? <span className="font-semibold gradient-text-secondary">Sign up</span>
            </button>
          </div>
        </div>

        {/* Features */}
        <div className="mt-6 grid grid-cols-3 gap-3 fade-in" style={{ animationDelay: '0.6s' }}>
          {[
            { icon: Shield, label: 'Secure' },
            { icon: Zap, label: 'Fast' },
            { icon: Sparkles, label: 'Modern' }
          ].map((feature, index) => (
            <div key={feature.label} className="text-center">
              <div className="w-12 h-12 mx-auto mb-2 rounded-xl bg-white/10 backdrop-blur-sm border border-white/20 flex items-center justify-center hover:scale-110 transition-transform duration-300">
                <feature.icon className="h-5 w-5 text-white/80" />
              </div>
              <p className="text-white/60 text-xs">{feature.label}</p>
            </div>
          ))}
        </div>

        {/* Attribution */}
        <div className="mt-8 text-center text-white/50 text-xs">
          <p>Nurtured by SMR Agro Ventures</p>
        </div>
      </div>
    </div>
  );
};

export default LoginForm;