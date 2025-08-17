import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { Eye, EyeOff, UserPlus, Shield, Award, Sprout } from 'lucide-react';
import Logo from '../Logo';
import { useAuth } from '../../contexts/AuthContext';

const schema = yup.object({
  name: yup.string().required('Name is required'),
  email: yup.string().email('Invalid email').required('Email is required'),
  password: yup.string().min(6, 'Password must be at least 6 characters').required('Password is required'),
  confirmPassword: yup.string()
    .oneOf([yup.ref('password')], 'Passwords must match')
    .required('Confirm password is required'),
  role: yup.string().oneOf(['admin', 'employee']).required('Role is required'),
});

type FormData = yup.InferType<typeof schema>;

interface RegisterFormProps {
  onToggleMode: () => void;
}

const RegisterForm: React.FC<RegisterFormProps> = ({ onToggleMode }) => {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { register: registerUser } = useAuth();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: yupResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      await registerUser(data.email, data.password, data.name, data.role as 'admin' | 'employee');
      // Success handling will be done by auth state change
    } catch (error) {
      // Error toast is handled in the auth context
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-r from-green-400 to-blue-400 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob floating"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-r from-purple-400 to-pink-400 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob floating" style={{ animationDelay: '2s' }}></div>
        <div className="absolute top-40 left-40 w-80 h-80 bg-gradient-to-r from-yellow-400 to-orange-400 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob floating" style={{ animationDelay: '4s' }}></div>
      </div>

      <div className="relative z-10 w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-12 bounce-in">
          <div className="flex justify-center mb-8">
            <Logo size="xl" showText={false} variant="white" className="floating" />
          </div>
          <h1 className="text-5xl font-bold gradient-text-success mb-2">Create Account</h1>
          <p className="text-emerald-300 text-xs font-medium tracking-wide">ROOTED RIGHT. PICKED WITH PRIDE</p>
          <p className="text-white/80 text-lg">Join Elite Harvest</p>
          <p className="text-white/60 text-sm mt-2">Start your smart farming journey today</p>
        </div>

        {/* Register Form */}
        <div className="premium-card p-8 slide-up">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div>
              <label htmlFor="name" className="block text-white font-semibold mb-3">
                Full Name
              </label>
              <input
                {...register('name')}
                type="text"
                className="input-glass w-full"
                placeholder="Enter your full name"
              />
              {errors.name && (
                <p className="mt-2 text-red-400 text-sm">{errors.name.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="email" className="block text-white font-semibold mb-3">
                Email Address
              </label>
              <input
                {...register('email')}
                type="email"
                className="input-glass w-full"
                placeholder="Enter your email"
              />
              {errors.email && (
                <p className="mt-2 text-red-400 text-sm">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="role" className="block text-white font-semibold mb-3">
                Role
              </label>
              <select
                {...register('role')}
                className="input-glass w-full"
              >
                <option value="">Select your role</option>
                <option value="admin">Admin</option>
                <option value="employee">Employee</option>
              </select>
              {errors.role && (
                <p className="mt-2 text-red-400 text-sm">{errors.role.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-white font-semibold mb-3">
                Password
              </label>
              <div className="relative">
                <input
                  {...register('password')}
                  type={showPassword ? 'text' : 'password'}
                  className="input-glass w-full pr-12"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-white/60 hover:text-white transition-colors"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-2 text-red-400 text-sm">{errors.password.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-white font-semibold mb-3">
                Confirm Password
              </label>
              <div className="relative">
                <input
                  {...register('confirmPassword')}
                  type={showConfirmPassword ? 'text' : 'password'}
                  className="input-glass w-full pr-12"
                  placeholder="Confirm your password"
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-white/60 hover:text-white transition-colors"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
              {errors.confirmPassword && (
                <p className="mt-2 text-red-400 text-sm">{errors.confirmPassword.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full btn-gradient-success flex items-center justify-center space-x-3 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  <span>Creating account...</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-5 w-5" />
                  <span>Create account</span>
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
              Already have an account? <span className="font-semibold gradient-text-primary">Sign in</span>
            </button>
          </div>
        </div>

        {/* Features */}
        <div className="mt-8 grid grid-cols-3 gap-4 fade-in" style={{ animationDelay: '0.6s' }}>
          {[
            { icon: Shield, label: 'Secure' },
            { icon: Award, label: 'Premium' },
            { icon: UserPlus, label: 'Easy Setup' }
          ].map((feature, index) => (
            <div key={feature.label} className="text-center">
              <div className="w-12 h-12 mx-auto mb-2 rounded-2xl bg-white/10 backdrop-blur-sm flex items-center justify-center hover:scale-110 transition-transform duration-300">
                <feature.icon className="h-6 w-6 text-white/80" />
              </div>
              <p className="text-white/60 text-sm">{feature.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default RegisterForm;