import { useAuth } from '../context/AuthContext';

export default function Profile() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-gray-800">Profile</h1>
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 max-w-md">
        <dl className="space-y-3">
          <div>
            <dt className="text-sm font-medium text-gray-500">Username</dt>
            <dd className="text-gray-800 font-medium">{user?.username}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">Email</dt>
            <dd className="text-gray-800">{user?.email}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
