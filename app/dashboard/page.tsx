
'use client';

import { useState, useEffect } from 'react';
import AdminLayout from '@/components/AdminLayout';
import ProtectedRoute from '@/components/ProtectedRoute';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';

import { Button } from '@/components/ui/button';

import {
  Users,
  UserCheck,
  UserPlus,
  UserRoundPen,
  FileCheck,
  ShoppingCart,
  Calendar,
  Eye,
  ArrowRight,
  CheckCircle,
  Clock,
  Banknote,
  ClipboardList, Video
} from 'lucide-react';

import Link from 'next/link';

// ======================================================
// DASHBOARD TYPES
// ======================================================

interface DashboardStats {
  freelancers: {
    totalOnboarded: number;
    pendingOnboarding: number;
    pendingProfileUpdates: number;

  };

  consumers: {
    today: number;
    thisWeek: number;
    lastWeek: number;
    thisMonth: number;
    trend: 'up' | 'down';
    percentage: number;
  };

  orders: {
    today: number;
    thisWeek: number;
    lastWeek: number;
    thisMonth: number;
    trend: 'up' | 'down';
    percentage: number;
  };

  orderStatus: {
    unassigned: number;
    open: number;
    completed: number;
    virtualMeetingsPending: number;
  };
  refunds: {
    pendingCount: number;
    pendingAmount: number;
    completedCount: number;
  };
}

// ======================================================
// REUSABLE MANAGEMENT SUMMARY CARD
// ======================================================

interface ManagementItem {
  title: string;
  count: number;
  icon: any;
  color: string;
  bgColor: string;
  link: string;
  actionLabel: string;
}
interface OrderItem {
  title: string;
  description: string;
  count: number;
  icon: any;
  color: string;
  bgColor: string;
  link: string;
  actionLabel: string;
}
const RefundSummaryCard = ({
  data
}: {
  data: DashboardStats['refunds'];
}) => (
  <Card className="bg-white border-0 shadow-lg">
    <CardContent className="p-5 sm:p-6">
      <div className="grid grid-cols-3 divide-x divide-gray-200">

        {[
          {
            title: 'Pending Refunds',
            value: data?.pendingCount ?? 0,
            icon: Clock,
            color: 'text-orange-600',
            bg: 'bg-orange-100',
            link: '/cancelled-orders?refundStatus=PENDING',
            action: 'Process Refunds'
          },
          {
            title: 'Amount to Refund',
            value: `₹${(data?.pendingAmount ?? 0).toLocaleString('en-IN')}`,
            icon: Banknote,
            color: 'text-red-600',
            bg: 'bg-red-100',
            link: '/cancelled-orders?refundStatus=PENDING',
            action: 'View Amount'
          },
          {
            title: 'Completed Refunds',
            value: data?.completedCount ?? 0,
            icon: CheckCircle,
            color: 'text-green-600',
            bg: 'bg-green-100',
            link: '/cancelled-orders?refundStatus=COMPLETED',
            action: 'View History'
          }
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="px-2 sm:px-5 flex flex-col items-center text-center"
            >
              <div className={`p-3 rounded-xl ${item.bg}`}>
                <Icon className={`h-6 w-6 ${item.color}`} />
              </div>

              <div className="text-xl sm:text-2xl font-bold text-gray-900 mt-3">
                {item.value}
              </div>

              <h3 className="text-xs sm:text-sm font-semibold text-gray-800 mt-2 min-h-10">
                {item.title}
              </h3>

              <Link
                href={item.link}
                className={`text-xs sm:text-sm font-semibold ${item.color} hover:underline mt-2`}
              >
                {item.action}
              </Link>
            </div>
          );
        })}

      </div>
    </CardContent>
  </Card>
);

const ManagementSummaryCard = ({
  items
}: {
  items: ManagementItem[];
}) => (
  <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
    <CardContent className="p-5 sm:p-6">

      <div className="grid grid-cols-3 divide-x divide-gray-200">

        {items.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="px-2 sm:px-5 flex flex-col items-center text-center"
            >

              <div className={`p-2 sm:p-3 rounded-xl ${item.bgColor}`}>
                <Icon className={`h-5 w-5 sm:h-6 sm:w-6 ${item.color}`} />
              </div>

              <div className="text-2xl sm:text-3xl font-bold text-gray-900 mt-3">
                {(item.count ?? 0).toLocaleString('en-IN')}
              </div>

              <h3 className="text-xs sm:text-sm font-semibold text-gray-800 mt-2 min-h-10">
                {item.title}
              </h3>

              <Link
                href={item.link}
                className={`text-xs sm:text-sm font-semibold ${item.color} hover:underline mt-2 inline-flex items-center gap-1`}
              >
                {item.actionLabel}
                <ArrowRight className="h-3 w-3" />
              </Link>

            </div>
          );
        })}

      </div>

    </CardContent>
  </Card>
);

const OrderSummaryCard = ({
  items
}: {
  items: OrderItem[];
}) => (
  <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
    <CardContent className="p-5 sm:p-6">

      <div className="grid grid-cols-4 divide-x divide-gray-200">

        {items.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="px-2 sm:px-5 flex flex-col items-center text-center"
            >

              <div className={`p-2 sm:p-3 rounded-xl ${item.bgColor}`}>
                <Icon className={`h-5 w-5 sm:h-6 sm:w-6 ${item.color}`} />
              </div>

              <div className="text-2xl sm:text-3xl font-bold text-gray-900 mt-3">
                {(item.count ?? 0).toLocaleString('en-IN')}
              </div>

              <h3 className="text-xs sm:text-sm font-semibold text-gray-800 mt-2 min-h-10">
                {item.title}
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                {item.description}
              </p>
              <Link
                href={item.link}
                className={`text-xs sm:text-sm font-semibold ${item.color} hover:underline mt-2 inline-flex items-center gap-1`}
              >
                {item.actionLabel}
                <ArrowRight className="h-3 w-3" />
              </Link>

            </div>
          );
        })}

      </div>

    </CardContent>
  </Card>
);

// ======================================================
// CONSUMER / ORDER STAT CARD
// ======================================================




const StatCard = ({
  title,
  icon: Icon,
  data,
  detailLink
}: {
  title: string;
  icon: any;
  data: DashboardStats['consumers'];
  detailLink: string;
}) => (
  <div className="w-full min-w-0 space-y-4">
    <div>
      <h2 className="text-xl font-semibold text-gray-900">
        {title}
      </h2>
      <p className="text-sm text-gray-500 mt-1">
        Monitor new consumer registrations.
      </p>
    </div>

    <Card className="w-full min-w-0 bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
      <CardContent className="w-full p-5 sm:p-6">
        <div className="grid w-full grid-cols-4 divide-x divide-gray-200">

          {[
            {
              key: 'today',
              label: 'Today',
              count: data?.today ?? 0,
              color: 'text-blue-600',
              bgColor: 'bg-blue-100',
              action: 'View Today'
            },
            {
              key: 'this-week',
              label: 'This Week',
              count: data?.thisWeek ?? 0,
              color: 'text-green-600',
              bgColor: 'bg-green-100',
              action: 'View This Week'
            },
            {
              key: 'last-week',
              label: 'Last Week',
              count: data?.lastWeek ?? 0,
              color: 'text-orange-600',
              bgColor: 'bg-orange-100',
              action: 'View Last Week'
            },
            {
              key: 'this-month',
              label: 'This Month',
              count: data?.thisMonth ?? 0,
              color: 'text-purple-600',
              bgColor: 'bg-purple-100',
              action: 'View This Month'
            }
          ].map((item) => (
            <div
              key={item.key}
              className="min-w-0 px-2 sm:px-5 flex flex-col items-center text-center"
            >
              <div className={`p-2 sm:p-3 rounded-xl ${item.bgColor}`}>
                <Icon className={`h-5 w-5 sm:h-6 sm:w-6 ${item.color}`} />
              </div>

              <div className="text-2xl sm:text-3xl font-bold text-gray-900 mt-3">
                {item.count.toLocaleString('en-IN')}
              </div>

              <h3 className="text-xs sm:text-sm font-semibold text-gray-800 mt-2 min-h-10">
                {item.label}
              </h3>

              <Link
                href={`${detailLink}?period=${item.key}`}
                className={`text-xs sm:text-sm font-semibold ${item.color} hover:underline mt-2 inline-flex items-center gap-1`}
              >
                {item.action}
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          ))}

        </div>
      </CardContent>
    </Card>
  </div>
);



// ======================================================
// MAIN DASHBOARD
// ======================================================

export default function DashboardPage() {

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;

  // ====================================================
  // FETCH DASHBOARD DATA
  // ====================================================

  useEffect(() => {

    const fetchStats = async () => {

      try {

        setIsLoading(true);

        const token = localStorage.getItem('adminToken');

        if (!token) {
          console.warn('No admin token found');
          return;
        }

        const response = await fetch(
          `${baseUrl}/api/admin/dashboard`,
          {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            }
          }
        );

        const data = await response.json();

        if (response.ok && data.success) {

          setStats(data.data);

        } else {

          console.error(
            'Failed to fetch dashboard:',
            data.message || 'Unknown error'
          );

          setStats(null);

        }

      } catch (error) {

        console.error('Error fetching dashboard:', error);
        setStats(null);

      } finally {

        setIsLoading(false);

      }

    };

    fetchStats();

  }, [baseUrl]);

  // ====================================================
  // CURRENT DATE
  // ====================================================

  const currentDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  // ====================================================
  // LOADING SKELETON
  // ====================================================

  if (isLoading) {

    return (
      <ProtectedRoute>
        <AdminLayout>

          <div className="space-y-6">

            <div className="flex items-center justify-between">

              <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Dashboard Overview
              </h1>

              <div className="flex items-center space-x-2 text-gray-500">
                <Calendar className="h-4 w-4" />
                <span className="text-sm">{currentDate}</span>
              </div>

            </div>

            {/* MANAGEMENT CARDS SKELETON */}

            {[1, 2].map((section) => (
              <div key={section} className="space-y-4">

                <div className="h-6 w-64 bg-gray-200 rounded animate-pulse" />

                <Card className="bg-white border-0 shadow-lg">
                  <CardContent className="p-6">

                    <div className="grid grid-cols-3 divide-x divide-gray-200">

                      {[1, 2, 3].map((item) => (
                        <div
                          key={item}
                          className="px-3 flex flex-col items-center gap-3"
                        >
                          <div className="h-12 w-12 bg-gray-200 rounded-xl animate-pulse" />
                          <div className="h-9 w-20 bg-gray-200 rounded animate-pulse" />
                          <div className="h-5 w-24 bg-gray-200 rounded animate-pulse" />
                          <div className="h-4 w-28 bg-gray-200 rounded animate-pulse" />
                        </div>
                      ))}

                    </div>

                  </CardContent>
                </Card>

              </div>
            ))}

            {/* STAT CARDS SKELETON */}

            <div className="grid gap-6 md:grid-cols-2">

              {[1, 2].map((i) => (
                <Card key={i} className="bg-white border-0 shadow-lg">
                  <CardContent className="p-6 space-y-3">
                    <div className="h-5 bg-gray-200 rounded animate-pulse" />
                    <div className="h-9 w-24 bg-gray-200 rounded animate-pulse" />
                    <div className="h-20 bg-gray-200 rounded animate-pulse" />
                  </CardContent>
                </Card>
              ))}

            </div>

          </div>

        </AdminLayout>
      </ProtectedRoute>
    );

  }

  // ====================================================
  // DASHBOARD UI
  // ====================================================

  return (

    <ProtectedRoute>
      <AdminLayout>

        <div className="space-y-8">

          {/* PAGE HEADER */}

          <div className="flex items-center justify-between">

            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Dashboard Overview
            </h1>

            <div className="flex items-center space-x-2 text-gray-500">
              <Calendar className="h-4 w-4" />
              <span className="text-sm">{currentDate}</span>
            </div>

          </div>

          {/* =================================================
              FREELANCER MANAGEMENT
          ================================================= */}

          {stats && (
            <div className="space-y-4">

              <div>
                <h2 className="text-xl font-semibold text-gray-900">
                  Freelancer Management
                </h2>

                <p className="text-sm text-gray-500 mt-1">
                  Monitor freelancer onboarding and profile approval requests.
                </p>
              </div>

              <ManagementSummaryCard
                items={[
                  {
                    title: 'Total Onboarded',
                    count: stats.freelancers?.totalOnboarded ?? 0,
                    icon: Users,
                    color: 'text-blue-600',
                    bgColor: 'bg-blue-100',
                    link: '/freelancer-details',
                    actionLabel: 'View Freelancers'
                  },
                  {
                    title: 'Pending Onboarding',
                    count: stats.freelancers?.pendingOnboarding ?? 0,
                    icon: UserPlus,
                    color: 'text-orange-600',
                    bgColor: 'bg-orange-100',
                    link: '/consultant-onboarding',
                    actionLabel: 'Review Onboarding'
                  },
                  {
                    title: 'Profile Update Requests',
                    count: stats.freelancers?.pendingProfileUpdates ?? 0,
                    icon: UserRoundPen,
                    color: 'text-purple-600',
                    bgColor: 'bg-purple-100',
                    link: '/profile-updates',
                    actionLabel: 'Review Updates'
                  }
                ]}
              />

            </div>
          )}


          {/* =================================================
    CONSUMER STATISTICS
================================================= */}

          {stats && (
            <div className="w-full min-w-0">
              <StatCard
                title="New Consumers"
                icon={UserCheck}
                data={stats.consumers}
                detailLink="/consumer-details"
              />
            </div>
          )}


          {/* =================================================
              ORDER MANAGEMENT
          ================================================= */}

          {stats && (
            <div className="space-y-4">

              <div className="flex items-center justify-between">

                <div>
                  <h2 className="text-xl font-semibold text-gray-900">
                    Order Management Overview
                  </h2>

                  <p className="text-sm text-gray-500 mt-1">
                    Monitor orders based on their current status.
                  </p>
                </div>



              </div>

              <OrderSummaryCard
                items={[
                  {
                    title: 'Unassigned Orders',
                    description: 'Orders awaiting freelancer assignment',
                    count: stats.orderStatus?.unassigned ?? 0,
                    icon: ClipboardList,
                    color: 'text-yellow-600',
                    bgColor: 'bg-yellow-100',
                    link: '/order-details?status=unassigned',
                    actionLabel: 'View Unassigned'
                  },
                  {
                    title: 'Virtual Meetings Pending',
                    description: 'Virtual orders awaiting meeting details',
                    count: stats.orderStatus?.virtualMeetingsPending ?? 0,
                    icon: Video,
                    color: 'text-purple-600',
                    bgColor: 'bg-purple-100',
                    link: '/order-details?meetingstatus=vmeetingpending',
                    actionLabel: 'Assign Meeting Links'
                  },
                  {
                    title: 'Active Orders',
                    description: 'Assigned orders ready for execution',
                    count: stats.orderStatus?.open ?? 0,
                    icon: Clock,
                    color: 'text-blue-600',
                    bgColor: 'bg-blue-100',
                    link: '/order-details?status=open',
                    actionLabel: 'View Active Orders'
                  },
                  {
                    title: 'Completed Orders',
                    description: 'Orders successfully completed',
                    count: stats.orderStatus?.completed ?? 0,
                    icon: CheckCircle,
                    color: 'text-green-600',
                    bgColor: 'bg-green-100',
                    link: '/order-details?status=completed',
                    actionLabel: 'View Completed'
                  }
                ]}
              />

            </div>
          )}
          {/* REFUND MANAGEMENT */}

          {stats && (
            <div className="space-y-4">

              <div>
                <h2 className="text-xl font-semibold text-gray-900">
                  Refund Management
                </h2>

                <p className="text-sm text-gray-500 mt-1">
                  Monitor customer refunds and pending refund payments.
                </p>
              </div>

              <RefundSummaryCard data={stats.refunds} />

            </div>
          )}
          {/* =================================================
              QUICK ACTIONS
          ================================================= */}

          <Card className="bg-white/80 backdrop-blur-xl border-0 shadow-xl">

            <CardHeader>

              <CardTitle className="text-xl font-semibold text-gray-900">
                Quick Actions
              </CardTitle>

              <CardDescription>
                Manage your platform efficiently
              </CardDescription>

            </CardHeader>

            <CardContent>

              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">

                {/* FREELANCER ONBOARDING */}

                <Link href="/consultant-onboarding">
                  <Button
                    variant="outline"
                    className="w-full h-16 hover:bg-orange-50 hover:border-orange-200"
                  >
                    <div className="text-center">
                      <UserPlus className="h-6 w-6 mx-auto mb-1 text-orange-600" />
                      <div className="text-sm font-medium">
                        Freelancer Onboarding
                      </div>
                    </div>
                  </Button>
                </Link>

                {/* PROFILE UPDATE APPROVAL */}

                <Link href="/profile-updates">
                  <Button
                    variant="outline"
                    className="w-full h-16 hover:bg-purple-50 hover:border-purple-200"
                  >
                    <div className="text-center">
                      <FileCheck className="h-6 w-6 mx-auto mb-1 text-purple-600" />
                      <div className="text-sm font-medium">
                        Profile Update Requests
                      </div>
                    </div>
                  </Button>
                </Link>

                {/* REFUND REQUESTS */}

                <Link href="/cancelled-orders">
                  <Button
                    variant="outline"
                    className="w-full h-16 hover:bg-blue-50 hover:border-blue-200"
                  >
                    <div className="text-center">
                      <ShoppingCart className="h-6 w-6 mx-auto mb-1 text-blue-600" />
                      <div className="text-sm font-medium">
                        Refund Requests
                      </div>
                    </div>
                  </Button>
                </Link>

                {/* WITHDRAWAL REQUESTS */}

                <Link href="/withdrawal-requests">
                  <Button
                    variant="outline"
                    className="w-full h-16 hover:bg-green-50 hover:border-green-200"
                  >
                    <div className="text-center">
                      <Banknote className="h-6 w-6 mx-auto mb-1 text-green-600" />
                      <div className="text-sm font-medium">
                        Withdrawal Requests
                      </div>
                    </div>
                  </Button>
                </Link>

              </div>

            </CardContent>

          </Card>

        </div>

      </AdminLayout>
    </ProtectedRoute>

  );

}
