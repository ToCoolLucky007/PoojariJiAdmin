'use client';
import { useSearchParams } from 'next/navigation';
import { useState, useEffect, useMemo } from 'react';
import AdminLayout from '@/components/AdminLayout';
import ProtectedRoute from '@/components/ProtectedRoute';
import PeriodFilter from '@/components/PeriodFilter';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  Search,
  Eye,
  Calendar,
  UserCheck,
  Mail,
  Phone,
  MapPin,
  ShoppingCart,
  IndianRupee,
  Clock,
  TrendingUp,
  Users
} from 'lucide-react';
import { TimePeriod, getDateRangeForPeriod, filterDataByDateRange, calculatePeriodComparison } from '@/lib/date-utils';

interface Consumer {
  id: string;
  name: string;
  email: string;
  phone: string;
  location: string;
  profileImage: string;
  joinedDate: string;
  lastActive: string;
  lastOrderDate: string | null;
  status: 'active' | 'inactive' | 'suspended';
  totalOrders: number;
  cancelledOrders: number;
  totalSpent: number;
  addresses: DeliveryAddress[];
}
interface DeliveryAddress {
  addressId: number;
  contactname: string;
  phone: string;
  addressname: string;
  address1: string;
  address2: string | null;
  pincode: string;
  location: string;
  isdeleted: number;
}
export default function ConsumerDetailsPage() {
  const searchParams = useSearchParams();

  const periodParam = searchParams.get('period');
  const [consumers, setConsumers] = useState<Consumer[]>([]);
  const [selectedConsumer, setSelectedConsumer] = useState<Consumer | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // 🔥 PERIOD FILTERING STATE - THIS CONTROLS THE TIME PERIOD
  const [selectedPeriod, setSelectedPeriod] = useState<TimePeriod>(
    (periodParam as TimePeriod) || 'this-month'
  );
  const [customDateRange, setCustomDateRange] = useState<{ from?: Date; to?: Date }>({});
  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;


  const fetchConsumers = async () => {
    try {
      setIsLoading(true);

      const token = localStorage.getItem('adminToken');
      if (!token) {
        console.warn('No admin token found');
        return;
      }
      const currentRange = getDateRangeForPeriod(selectedPeriod, customDateRange);

      const startDate = new Date(currentRange.from).toISOString().split('T')[0];
      const endDate = new Date(currentRange.to).toISOString().split('T')[0];
      const response = await fetch(`${baseUrl}/api/admin/consumers?startdate=${startDate}&enddate=${endDate}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (response.ok && data.success && Array.isArray(data.data)) {
        setConsumers(
          data.data.map((consumer: any) => ({
            ...consumer,
            addresses:
              typeof consumer.addresses === 'string'
                ? JSON.parse(consumer.addresses)
                : consumer.addresses || [],
            totalOrders: Number(consumer.totalOrders) || 0,
            cancelledOrders: Number(consumer.cancelledOrders) || 0,
            totalSpent: Number(consumer.totalSpent) || 0
          }))
        );

      } else {
        console.error('Failed to fetch consultants:', data.message || 'Unknown error');
        setConsumers([]);

      }
    } catch (error) {
      console.error('Error fetching consultants:', error);
      setConsumers([]);

    } finally {
      setIsLoading(false);
    }
  };
  useEffect(() => {
    const validPeriods: TimePeriod[] = [
      'today',
      'yesterday',
      'this-week',
      'last-week',
      'this-month',
      'last-month',
      'custom'
    ];

    if (periodParam && validPeriods.includes(periodParam as TimePeriod)) {
      setSelectedPeriod(periodParam as TimePeriod);
    }
  }, [periodParam]);
  useEffect(() => {
    if (selectedPeriod === 'custom' && (!customDateRange.from || !customDateRange.to)) {
      return; // wait for full date selection
    }

    fetchConsumers();
  }, [selectedPeriod, customDateRange.from, customDateRange.to]);

  // 🔥 FILTER DATA BY PERIOD AND OTHER CRITERIA - THIS IS WHERE THE MAGIC HAPPENS
  const filteredConsumers = useMemo(() => {
    let filtered = consumers;

    if (searchTerm) {
      filtered = filtered.filter(consumer =>
        consumer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        consumer.email.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(consumer => consumer.status === statusFilter);
    }

    return filtered;
  }, [consumers, searchTerm, statusFilter]);
  // 🔥 CALCULATE PERIOD COMPARISON - COMPARES CURRENT VS PREVIOUS PERIOD
  const periodComparison = useMemo(() => {
    const currentRange = getDateRangeForPeriod(selectedPeriod, customDateRange);
    const currentData = filterDataByDateRange(consumers, 'joinedDate', currentRange);

    // Get previous period data for comparison
    let previousPeriod: TimePeriod = 'last-month';
    if (selectedPeriod === 'today') previousPeriod = 'yesterday';
    else if (selectedPeriod === 'this-week') previousPeriod = 'last-week';
    else if (selectedPeriod === 'this-month') previousPeriod = 'last-month';

    const previousRange = getDateRangeForPeriod(previousPeriod);
    const previousData = filterDataByDateRange(consumers, 'joinedDate', previousRange);

    return calculatePeriodComparison(currentData, previousData);
  }, [consumers, selectedPeriod, customDateRange]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Active</Badge>;
      case 'inactive':
        return <Badge variant="secondary">Inactive</Badge>;
      default:
        return <Badge variant="destructive">Suspended</Badge>;
    }
  };



  if (isLoading) {
    return (
      <ProtectedRoute>
        <AdminLayout>
          <div className="space-y-6">
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Consumer Details
            </h1>
            <div className="grid gap-4">
              {[1, 2, 3, 4].map((i) => (
                <Card key={i} className="bg-white/80 backdrop-blur-xl border-0 shadow-xl">
                  <CardContent className="p-6">
                    <div className="flex items-center space-x-4">
                      <div className="w-16 h-16 bg-gray-200 rounded-full animate-pulse"></div>
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                        <div className="h-3 bg-gray-200 rounded animate-pulse w-2/3"></div>
                      </div>
                      <div className="w-20 h-8 bg-gray-200 rounded animate-pulse"></div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </AdminLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <AdminLayout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Consumer Details
            </h1>
            <Badge variant="outline" className="text-lg px-3 py-1">
              {filteredConsumers.length} Consumers
            </Badge>
          </div>

          {/* 🔥 PERIOD FILTER COMPONENT - THIS IS THE UI FOR SELECTING TIME PERIODS */}
          <PeriodFilter
            selectedPeriod={selectedPeriod}
            onPeriodChange={(period) => {
              setSelectedPeriod(period);
              setSearchTerm(''); // ✅ clear search text
            }}
            customDateRange={customDateRange}
            onCustomDateRangeChange={(from, to) => setCustomDateRange({ from, to })}
            showComparison={false}
            title="Filter Consumers by Join Date"
            description="View consumers who joined during the selected period"
          />

          {/* Stats Cards */}
          <div className="grid gap-4 md:grid-cols-4">
            <Card className="bg-white/80 backdrop-blur-xl border-0 shadow-xl">
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <UserCheck className="h-8 w-8 text-blue-600" />
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{filteredConsumers.length}</p>
                    <p className="text-sm text-gray-500">Total Consumers</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white/80 backdrop-blur-xl border-0 shadow-xl">
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <TrendingUp className="h-8 w-8 text-green-600" />
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{filteredConsumers.filter(c => c.status === 'active').length}</p>
                    <p className="text-sm text-gray-500">Active</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white/80 backdrop-blur-xl border-0 shadow-xl">
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <ShoppingCart className="h-8 w-8 text-purple-600" />
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{filteredConsumers.reduce((sum, c) => sum + c.totalOrders, 0)}</p>
                    <p className="text-sm text-gray-500">Total Orders</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white/80 backdrop-blur-xl border-0 shadow-xl">
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <IndianRupee className="h-8 w-8 text-green-600" />
                  <div>
                    <p className="text-2xl font-bold text-gray-900">  {filteredConsumers.reduce((sum, c) => sum + (Number(c.totalSpent) || 0), 0).toLocaleString('en-IN', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2
                    })}</p>
                    <p className="text-sm text-gray-500">Total Revenue</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-white/80 backdrop-blur-xl border-0 shadow-xl">
            <CardHeader>
              <CardTitle>Additional Filters</CardTitle>
              <CardDescription>Search and filter consumer profiles</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <Label htmlFor="search">Search</Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      id="search"
                      placeholder="Search by name, email, or categories..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="status">Status</Label>
                  <select
                    id="status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="all">All Status</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4">
            {filteredConsumers.map((consumer) => (
              <Card key={consumer.id} className="bg-white/80 backdrop-blur-xl border-0 shadow-xl hover:shadow-2xl transition-all duration-300">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <img
                        src={consumer.profileImage}
                        alt={consumer.name}
                        className="w-16 h-16 rounded-full object-cover border-2 border-gray-200"
                      />
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">{consumer.name}</h3>
                        <p className="text-sm text-gray-600">{consumer.email}</p>
                        <p className="text-sm text-gray-500">
                          <MapPin className="w-3 h-3 inline mr-1" />
                          {consumer.location}
                        </p>
                        <div className="flex items-center space-x-4 mt-1">
                          <span className="text-sm text-gray-500">{consumer.totalOrders} orders</span>
                          <span className="text-sm font-medium text-green-600">₹{consumer.totalSpent.toLocaleString()} spent</span>

                        </div>

                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      {getStatusBadge(consumer.status)}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedConsumer(consumer)}
                      >
                        <Eye className="w-4 h-4 mr-2" />
                        View Profile
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {filteredConsumers.length === 0 && (
            <Card className="bg-white/80 backdrop-blur-xl border-0 shadow-xl">
              <CardContent className="p-12 text-center">
                <UserCheck className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No consumers found</h3>
                <p className="text-gray-500">Try adjusting your search, filters, or time period.</p>
              </CardContent>
            </Card>
          )}



          {/* Detail Modal */}
          <Dialog
            open={!!selectedConsumer}
            onOpenChange={() => setSelectedConsumer(null)}
          >
            <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">

              <DialogHeader>
                <DialogTitle>Customer Profile</DialogTitle>
                <DialogDescription>
                  Customer information, order statistics and delivery addresses
                </DialogDescription>
              </DialogHeader>

              {selectedConsumer && (
                <div className="space-y-5">

                  {/* Customer Information */}
                  <div className="flex items-center gap-4">
                    <img
                      src={selectedConsumer.profileImage}
                      alt={selectedConsumer.name}
                      className="w-20 h-20 rounded-full object-cover border-2 border-gray-200"
                    />

                    <div className="space-y-1">
                      <h3 className="text-xl font-semibold text-gray-900">
                        {selectedConsumer.name}
                      </h3>

                      <p className="text-sm text-gray-600 flex items-center gap-2">
                        <Mail className="w-4 h-4" />
                        {selectedConsumer.email}
                      </p>

                      <p className="text-sm text-gray-600 flex items-center gap-2">
                        <Phone className="w-4 h-4" />
                        {selectedConsumer.phone}
                      </p>

                      <p className="text-sm text-gray-500 flex items-center gap-2">
                        <MapPin className="w-4 h-4" />
                        {selectedConsumer.location || 'Location not available'}
                      </p>

                      {getStatusBadge(selectedConsumer.status)}
                    </div>
                  </div>

                  {/* Order Statistics */}
                  <div className="bg-blue-50 p-4 rounded-lg space-y-3">

                    <h4 className="font-semibold text-gray-900">
                      Order Statistics
                    </h4>

                    <div className="grid grid-cols-2 gap-3">

                      <div className="bg-white rounded-lg p-3">
                        <p className="text-xs text-gray-500">
                          Total Orders
                        </p>
                        <p className="text-2xl font-bold text-gray-900">
                          {selectedConsumer.totalOrders}
                        </p>
                      </div>

                      <div className="bg-white rounded-lg p-3">
                        <p className="text-xs text-gray-500">
                          Cancelled Orders
                        </p>
                        <p className="text-2xl font-bold text-red-600">
                          {selectedConsumer.cancelledOrders}
                        </p>
                      </div>

                      <div className="bg-white rounded-lg p-3 col-span-2">
                        <p className="text-xs text-gray-500">
                          Total Amount Spent
                        </p>
                        <p className="text-2xl font-bold text-green-700">
                          ₹{Number(selectedConsumer.totalSpent).toLocaleString('en-IN', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2
                          })}
                        </p>
                      </div>

                    </div>

                    <div className="flex justify-between text-sm pt-1">
                      <span className="text-gray-600">
                        Last Order Date
                      </span>

                      <span className="font-medium text-gray-900">
                        {selectedConsumer.lastOrderDate
                          ? new Date(
                            selectedConsumer.lastOrderDate + 'T00:00:00'
                          ).toLocaleDateString('en-IN')
                          : 'No orders yet'}
                      </span>
                    </div>

                  </div>

                  {/* Account Activity */}
                  <div className="bg-green-50 p-4 rounded-lg space-y-3">

                    <h4 className="font-semibold text-gray-900">
                      Account Activity
                    </h4>

                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">
                        Joined Date
                      </span>

                      <span className="font-medium">
                        {selectedConsumer.joinedDate
                          ? new Date(
                            selectedConsumer.joinedDate + 'T00:00:00'
                          ).toLocaleDateString('en-IN')
                          : '-'}
                      </span>
                    </div>

                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">
                        Account Status
                      </span>

                      {getStatusBadge(selectedConsumer.status)}
                    </div>

                  </div>

                  {/* Delivery Addresses */}
                  <div className="space-y-3">

                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold text-gray-900">
                        Delivery Addresses
                      </h4>

                      <Badge variant="outline">
                        {selectedConsumer.addresses?.length || 0} Addresses
                      </Badge>
                    </div>

                    {selectedConsumer.addresses?.length > 0 ? (

                      <div className="space-y-3">

                        {selectedConsumer.addresses.map((address) => (

                          <div
                            key={address.addressId}
                            className={`border rounded-lg p-4 space-y-2 ${Number(address.isdeleted) === 1
                              ? 'bg-gray-50 opacity-70'
                              : 'bg-white'
                              }`}
                          >

                            {/* Address Heading */}
                            <div className="flex items-center justify-between">

                              <div className="flex items-center gap-2">
                                <MapPin className="w-4 h-4 text-blue-600" />

                                <h5 className="font-semibold text-gray-900">
                                  {address.addressname || 'Delivery Address'}
                                </h5>
                              </div>

                              <Badge
                                variant={
                                  Number(address.isdeleted) === 1
                                    ? 'secondary'
                                    : 'default'
                                }
                              >
                                {Number(address.isdeleted) === 1
                                  ? 'Deleted'
                                  : 'Active'}
                              </Badge>

                            </div>

                            {/* Contact Information */}
                            <p className="text-sm font-medium text-gray-800">
                              {address.contactname}
                            </p>

                            <p className="text-sm text-gray-600 flex items-center gap-2">
                              <Phone className="w-3 h-3" />
                              {address.phone}
                            </p>

                            {/* Full Address */}
                            <div className="text-sm text-gray-600 leading-relaxed">

                              {[
                                address.address1,
                                address.address2,
                                address.location,
                                address.pincode
                              ]
                                .filter(Boolean)
                                .join(', ')}

                            </div>

                          </div>

                        ))}

                      </div>

                    ) : (

                      <div className="border rounded-lg p-6 text-center">
                        <MapPin className="w-8 h-8 text-gray-400 mx-auto mb-2" />

                        <p className="text-sm text-gray-500">
                          No delivery addresses available.
                        </p>
                      </div>

                    )}

                  </div>

                </div>
              )}

            </DialogContent>
          </Dialog>

        </div>
      </AdminLayout>
    </ProtectedRoute>
  );
}