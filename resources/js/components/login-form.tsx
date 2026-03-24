import { FormButton, FormInput } from '@/components/common';
import { Card, CardContent } from '@/components/ui/card';
import { FieldGroup } from '@/components/ui/field';
import authService from '@/lib/authService';
import { cn } from '@/lib/utils';
import { useState } from 'react';
import axios from 'axios';

// Configure axios for CSRF cookie request
const csrfAxios = axios.create({
    withCredentials: true,
    headers: {
        'X-Requested-With': 'XMLHttpRequest',
    },
});

interface LoginFormErrors {
    email?: Array<{ message: string }>;
    password?: Array<{ message: string }>;
    general?: Array<{ message: string }>;
}

export function LoginForm({
    className,
    ...props
}: React.ComponentProps<'div'>) {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errors, setErrors] = useState<LoginFormErrors>({});
    const [formData, setFormData] = useState({
        email: '',
        password: '',
    });

    const handleInputChange = (field: string, value: string) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
        if (errors[field as keyof LoginFormErrors]) {
            setErrors((prev) => {
                const newErrors = { ...prev };
                delete newErrors[field as keyof LoginFormErrors];
                return newErrors;
            });
        }
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setIsSubmitting(true);
        setErrors({});

        try {
            await csrfAxios.get('/sanctum/csrf-cookie');
            const response = await authService.login({
                email: formData.email,
                password: formData.password,
            });

            if (response.success && response.data?.user) {
                window.location.href = '/';
                return;
            }

            if (response.errors) {
                const formattedErrors: LoginFormErrors = {};
                Object.entries(response.errors).forEach(([key, messages]) => {
                    formattedErrors[key as keyof LoginFormErrors] = (
                        messages as string[]
                    ).map((msg) => ({ message: msg }));
                });
                setErrors(formattedErrors);
            } else {
                setErrors({
                    general: [
                        { message: response.message || 'Login failed' },
                    ],
                });
            }
        } catch (error: any) {
            console.error('Login error:', error);

            const responseErrors = error.errors || error.response?.data?.errors;
            if (responseErrors) {
                const formattedErrors: LoginFormErrors = {};
                Object.entries(responseErrors).forEach(([key, messages]) => {
                    formattedErrors[key as keyof LoginFormErrors] = (
                        messages as string[]
                    ).map((msg) => ({ message: msg }));
                });
                setErrors(formattedErrors);
            } else {
                setErrors({
                    general: [
                        {
                            message:
                                error.message ||
                                error.response?.data?.message ||
                                'Invalid credentials. Please try again.',
                        },
                    ],
                });
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className={cn('flex flex-col gap-6 bg-white', className)} {...props}>
            <Card className="overflow-hidden p-0 shadow-lg bg-whiite text-black border-none">
                <CardContent className="grid p-0 md:grid-cols-2">
                    {/* Form Section */}
                    <form onSubmit={handleSubmit} className="p-6 md:p-8">
                        <FieldGroup className="py-5">
                            {/* Header */}
                            <div className="flex flex-col items-center gap-2 text-center">
                                <h1 className="text-2xl text-black font-bold">
                                    Welcome back
                                </h1>
                                <p className="text-balance text-black">
                                    Login to your Inventory Management System
                                </p>
                            </div>

                            {/* General Error */}
                            {errors.general && (
                                <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                                    {errors.general[0]?.message}
                                </div>
                            )}

                            {/* Email Input */}
                            <FormInput
                                id="email"
                                type="email"
                                label="Email Address"
                                placeholder="user@inventory.com"
                                value={formData.email}
                                disableDark={true}
                                onChange={(e) =>
                                    handleInputChange('email', e.target.value)
                                }
                                error={errors.email}
                                helper="Enter your registered email address"
                                required
                                disabled={isSubmitting}
                                autoComplete="email"
                            />

                            {/* Password Input */}
                            <FormInput
                                id="password"
                                type="password"
                                label="Password"
                                placeholder="Enter your password"
                                value={formData.password}
                                disableDark={true}
                                onChange={(e) =>
                                    handleInputChange(
                                        'password',
                                        e.target.value,
                                    )
                                }
                                error={errors.password}
                                helper="Enter your secure password"
                                required
                                disabled={isSubmitting}
                                autoComplete="current-password"
                            />

                            {/* Remember Me & Forgot Password */}
                            <div className="flex items-center justify-between text-sm">
                                <label className="flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        className="rounded"
                                    />
                                    <span>Remember me</span>
                                </label>
                            </div>

                            {/* Submit Button */}
                            <FormButton
                                type="submit"
                                isLoading={isSubmitting}
                                className="w-full dark:text-white"
                                size="lg"
                            >
                                Login
                            </FormButton>
                        </FieldGroup>
                    </form>

                    {/* Image Section */}
                    <div className="relative hidden md:block">
                        <img
                            src="/assets/img/login.jpg"
                            alt="Login illustration"
                            className="absolute inset-0 h-full w-full object-cover"
                        />
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
