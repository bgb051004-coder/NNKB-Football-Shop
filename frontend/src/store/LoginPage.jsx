import { useLocation } from 'react-router-dom';
import { TextLink } from '@/components/ui/text-link';
import LoginForm from '../components/LoginForm';
import AuthLayout from './components/AuthLayout';

export default function LoginPage() {
  const { state } = useLocation();
  return (
    <AuthLayout title="Đăng nhập" description="Đăng nhập để đặt hàng và xem lại đơn của bạn. Áo đang có trong giỏ vẫn được giữ." footer={<>Chưa có tài khoản? <TextLink to="/register" state={state}>Tạo tài khoản</TextLink></>}>
      <LoginForm />
    </AuthLayout>
  );
}
