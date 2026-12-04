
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
import { Badge } from '@/components/ui/badge';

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
  ClipboardList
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
  };
}

// ======================================================
// FREELANCER OVERVIEW CARD
// ======================================================

const FreelancerOverviewCard = ({
  title,
  count,
  description,
  icon: Icon,
  color,
  bgColor,
  link,
  actionLabel
}: {
  title: string;
  count: number;
  description: string;
  icon: any;
  color: string;
  bgColor: string;
  link: string;
  actionLabel: string;
}) => (
  <Link href={link} className="block h-full">
    <Card className="h-full bg-white border-0 shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer">

      <CardContent className="p-6">

        <div className="flex items-center justify-between">

          <div className={`p-3 rounded-xl ${bgColor}`}>
            <Icon className={`h-6 w-6 ${color}`} />
          </div>

          <ArrowRight className={`h-5 w-5 ${color}`} />

        </div>

        <div className="mt-5">

          <div className="text-3xl font-bold text-gray-900">
            {(count ?? 0).toLocaleString('en-IN')}
          </div>

          <h3 className="text-base font-semibold text-gray-800 mt-2">
            {title}
          </h3>

          <p className="text-sm text-gray-500 mt-1 min-h-10">
            {description}
          </p>

        </div>

        <div className={`mt-5 pt-4 border-t flex items-center justify-between ${color}`}>

          <span className="text-sm font-semibold">
            {actionLabel}
          </span>

          <ArrowRight className="h-4 w-4" />

        </div>

      </CardContent>

    </Card>
  </Link>
);

// ======================================================
// REUSABLE CONSUMER / ORDER STAT CARD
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
  <Card className="bg-white/80 backdrop-blur-xl border-0 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-[1.02]">

    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">

      <CardTitle className="text-sm font-medium text-gray-600">
        {title}
      </CardTitle>

      <Icon className="h-4 w-4 text-blue-600" />

    </CardHeader>

    <CardContent>

      <div className="space-y-4">

        <div className="text-2xl font-bold text-gray-900">
          {data.today}
        </div>

        <div className="text-xs text-gray-500 mb-4">
          Today
        </div>

        <div className="grid grid-cols-3 gap-4 text-center">

          <div>
            <div className="text-lg font-semibold text-gray-800">
              {data.thisWeek}
            </div>
            <div className="text-xs text-gray-500">
              This Week
            </div>
          </div>

          <div>
            <div className="text-lg font-semibold text-gray-600">
              {data.lastWeek}
            </div>
            <div className="text-xs text-gray-500">
              Last Week
            </div>
          </div>

          <div>
            <div className="text-lg font-semibold text-blue-600">
              {data.thisMonth}
            </div>
            <div className="text-xs text-gray-500">
              This Month
            </div>
          </div>

        </div>

        <Link href={detailLink}>
          <Button
            variant="outline"
            className="w-full mt-4 hover:bg-blue-50 hover:border-blue-200 transition-colors"
          >
            <Eye className="w-4 h-4 mr-2" />
            View Details
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </Link>

      </div>

    </CardContent>

  </Card>
);

// ======================================================
// ORDER STATUS CARD
// ======================================================

const OrderStatusCard = ({
  title,
  count,
  description,
  icon: Icon,
  color,
  bgColor,
  link
}: {
  title: string;
  count: number;
  description: string;
  icon: any;
  color: string;
  bgColor: string;
  link: string;
}) => (
  <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-[1.02]">

    <CardContent className="p-5">

      <div className="flex items-center justify-between">

        <div className={`p-3 rounded-xl ${bgColor}`}>
          <Icon className={`h-6 w-6 ${color}`} />
        </div>

        <Badge variant="outline">
          Orders
        </Badge>

      </div>

      <div className="mt-4">

        <div className="text-3xl font-bold text-gray-900">
          {count ?? 0}
        </div>

        <h3 className="text-sm font-semibold text-gray-800 mt-1">
          {title}
        </h3>

        <p className="text-xs text-gray-500 mt-1">
          {description}
        </p>

      </div>

      <Link href={link}>
        <Button
          variant="outline"
          className="w-full mt-5"
        >
          <Eye className="w-4 h-4 mr-2" />
          View Orders
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </Link>

    </CardContent>

  </Card>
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

      } finally {

        setIsLoading(false);

      }

    };

    fetchStats();

  }, []);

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
  // LOADING SCREEN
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
                <span className="text-sm">
                  {currentDate}
                </span>
              </div>

            </div>

            {/* LOADING SKELETON */}

            <div className="space-y-4">

              <div className="h-6 w-64 bg-gray-200 rounded animate-pulse" />

              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">

                {[1, 2, 3].map((i) => (
                  <Card
                    key={i}
                    className="bg-white border-0 shadow-lg"
                  >
                    <CardContent className="p-6 space-y-4">

                      <div className="h-12 w-12 bg-gray-200 rounded-xl animate-pulse" />

                      <div className="h-9 w-24 bg-gray-200 rounded animate-pulse" />

                      <div className="h-5 w-40 bg-gray-200 rounded animate-pulse" />

                      <div className="h-4 w-full bg-gray-200 rounded animate-pulse" />

                      <div className="h-10 w-full bg-gray-200 rounded animate-pulse" />

                    </CardContent>
                  </Card>
                ))}

              </div>

            </div>

            {/* OTHER CARDS LOADING */}

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">

              {[1, 2, 3].map((i) => (
                <Card key={i} className="bg-white border-0 shadow-lg">
                  <CardContent className="p-6 space-y-3">
                    <div className="h-5 bg-gray-200 rounded animate-pulse" />
                    <div className="h-9 bg-gray-200 rounded animate-pulse" />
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

              <span className="text-sm">
                {currentDate}
              </span>

            </div>

          </div>

          {/* =================================================
              FREELANCER MANAGEMENT OVERVIEW
          ================================================= */}

          {stats && (

            <div className="space-y-4">

              <div className="flex items-center justify-between">

                <div>
                  <h2 className="text-xl font-semibold text-gray-900">
                    Freelancer Management
                  </h2>

                  <p className="text-sm text-gray-500 mt-1">
                    Monitor freelancer onboarding and profile approval requests.
                  </p>
                </div>

                <Link href="/freelancer-details">
                  <Button variant="outline" size="sm">
                    All Freelancers
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>

              </div>

              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">

                {/* TOTAL ONBOARDED */}

                <FreelancerOverviewCard
                  title="Total Onboarded"
                  count={stats.freelancers?.totalOnboarded ?? 0}
                  description="Freelancers successfully onboarded and active on the platform."
                  icon={Users}
                  color="text-blue-600"
                  bgColor="bg-blue-100"
                  link="/freelancer-details"
                  actionLabel="View Freelancers"
                />

                {/* PENDING ONBOARDING */}

                <FreelancerOverviewCard
                  title="Pending Onboarding"
                  count={stats.freelancers?.pendingOnboarding ?? 0}
                  description="New freelancer registrations awaiting admin approval."
                  icon={UserPlus}
                  color="text-orange-600"
                  bgColor="bg-orange-100"
                  link="/consultant-onboarding"
                  actionLabel="Review Onboarding"
                />

                {/* PROFILE UPDATE REQUESTS */}

                <FreelancerOverviewCard
                  title="Profile Update Requests"
                  count={stats.freelancers?.pendingProfileUpdates ?? 0}
                  description="Existing freelancers waiting for approval of their updated profiles."
                  icon={UserRoundPen}
                  color="text-purple-600"
                  bgColor="bg-purple-100"
                  link="/profile-updates"
                  actionLabel="Review Profile Updates"
                />

              </div>

            </div>

          )}

          {/* =================================================
              CONSUMER AND ORDER STATISTICS
          ================================================= */}

          {stats && (

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-2">

              <StatCard
                title="New Consumers"
                icon={UserCheck}
                data={stats.consumers}
                detailLink="/consumer-details"
              />

              <StatCard
                title="Orders Placed"
                icon={ShoppingCart}
                data={stats.orders}
                detailLink="/order-details"
              />

            </div>

          )}

          {/* =================================================
              ORDER MANAGEMENT OVERVIEW
          ================================================= */}

          {stats && (

            <div className="space-y-4">

              <div className="flex items-center justify-between">

                <div>
                  <h2 className="text-xl font-semibold text-gray-900">
                    Order Management Overview
                  </h2>

                  <p className="text-sm text-gray-500 mt-1">
                    Monitor orders based on their current status
                  </p>
                </div>

                <Link href="/order-details">
                  <Button variant="outline" size="sm">
                    All Orders
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>

              </div>

              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">

                {/* UNASSIGNED ORDERS */}

                <OrderStatusCard
                  title="Unassigned Orders"
                  count={stats.orderStatus?.unassigned ?? 0}
                  description="Awaiting service provider assignment"
                  icon={ClipboardList}
                  color="text-yellow-600"
                  bgColor="bg-yellow-100"
                  link="/order-details?status=unassigned"
                />

                {/* OPEN ORDERS */}

                <OrderStatusCard
                  title="Open Orders"
                  count={stats.orderStatus?.open ?? 0}
                  description="Assigned to providers or currently being handled by them."
                  icon={Clock}
                  color="text-blue-600"
                  bgColor="bg-blue-100"
                  link="/order-details?status=open"
                />

                {/* COMPLETED ORDERS */}

                <OrderStatusCard
                  title="Completed Orders"
                  count={stats.orderStatus?.completed ?? 0}
                  description="Orders that have been completed"
                  icon={CheckCircle}
                  color="text-green-600"
                  bgColor="bg-green-100"
                  link="/order-details?status=completed"
                />

              </div>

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

                <Link href="/freelancer-onboarding">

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

                <Link href="/freelancer-profile-approval">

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
