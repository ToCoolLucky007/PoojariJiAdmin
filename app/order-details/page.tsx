'use client';
import { Phone } from 'lucide-react';
import { MapPin } from 'lucide-react';
import { Loader2 } from 'lucide-react';
import { UserX } from 'lucide-react';
import { useState, useEffect, useMemo } from 'react';
import AdminLayout from '@/components/AdminLayout';
import ProtectedRoute from '@/components/ProtectedRoute';
import PeriodFilter from '@/components/PeriodFilter';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Download, FileText } from "lucide-react";
import { useSearchParams } from 'next/navigation';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  Search,
  Eye,
  Calendar,
  ShoppingCart,
  IndianRupee,
  User,
  Clock,
  CheckCircle,
  AlertCircle,
  Package,
  TrendingUp,
  ShoppingBag,
  Hash,
  Scale
} from 'lucide-react';
import { TimePeriod, getDateRangeForPeriod, filterDataByDateRange, calculatePeriodComparison } from '@/lib/date-utils';
//LM
interface OrderItem {
  price: number;
  itemid: number;
  itemname: string;
  quantity: number;
  bookingid: number;
  measurement: string;
}

interface Order {
  id: string;
  orderId: string;
  freelancerId: number | null;
  consumeraddressid: number;
  invoiceUrl: string | null;
  customerName: string;
  customerEmail: string;
  customerAddress: String;
  contactPerson: String;
  contactNumber: String;
  freelancerName: string;
  freelancerPhonenumber: string;
  freelancerEmail: string;
  freelancerAddress?: string;
  freelancerCity?: string;
  freelancerState?: string;
  freelancerZipcode?: string;
  serviceId: number;
  serviceName: string;
  category: string;
  orderAmount: number;
  servicefee: number;
  itemfee: number;
  portalfee: number;
  orderDate: string;
  deliveryDate: string;
  iscancelled: String;
  status: 'unassigned' | 'open' | 'completed';
  displaystatus: 'unassigned' | 'assigned' | 'in-progress' | 'completed' | 'cancelled';
  paymentStatus: 'paid' | 'pending' | 'refunded';

  items: OrderItem[];
}
interface UpcomingOrder {
  orderid: number;
  ordernumber?: string;
  date: string;
  time: string;
  location: string;
}
interface Freelancer {
  consultantid: number;
  description: string;
  alias: string;
  profilepic: string;
  phonenumber: string;
  experience: number;
  sex: string;
  address?: string;
  city?: string;
  state?: string;
  zipcode?: string;
  upcomingorders: UpcomingOrder[];
}


export default function OrderDetailsPage() {
  const searchParams = useSearchParams();


  const [isFreelancerDialogOpen, setIsFreelancerDialogOpen] = useState(false);
  const [freelancers, setFreelancers] = useState<Freelancer[]>([]);
  const [isLoadingFreelancers, setIsLoadingFreelancers] = useState(false);
  const [selectedFreelancer, setSelectedFreelancer] = useState<number | null>(null);
  const [isAssigning, setIsAssigning] = useState(false);
  const [assignOrder, setAssignOrder] = useState<Order | null>(null);

  const dashboardStatus = searchParams.get('status');
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>(
    dashboardStatus || 'all'
  );

  useEffect(() => {
    setStatusFilter(dashboardStatus || 'all');
  }, [dashboardStatus]);

  // 🔥 PERIOD FILTERING STATE - THIS CONTROLS THE TIME PERIOD
  const [selectedPeriod, setSelectedPeriod] = useState<TimePeriod>('this-month');
  const [customDateRange, setCustomDateRange] = useState<{ from?: Date; to?: Date }>({});
  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
  const formatAddress = (
    address?: string,
    city?: string,
    state?: string,
    zipcode?: string
  ) => {
    return [address, city, state, zipcode]
      .filter(value => value && value.trim())
      .join(', ');
  };

  const handleRemoveFreelancer = async () => {
    if (!assignOrder) return;

    if (!confirm('Are you sure you want to remove the assigned freelancer?')) {
      return;
    }

    try {
      setIsAssigning(true);

      const token = localStorage.getItem('adminToken');

      const response = await fetch(`${baseUrl}/api/admin/order/assign`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          orderid: assignOrder.orderId,
          consultantid: null
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Failed to remove freelancer');
      }

      setIsFreelancerDialogOpen(false);
      setSelectedFreelancer(null);
      setAssignOrder(null);

      window.location.reload();

    } catch (error) {
      console.error('Remove freelancer error:', error);
      alert(error instanceof Error ? error.message : 'Failed to remove freelancer');
    } finally {
      setIsAssigning(false);
    }
  };

  const handleOpenAssignFreelancer = async (order: Order) => {
    setAssignOrder(order);
    setFreelancers([]);
    setSelectedFreelancer(order.freelancerId ?? null);
    setIsFreelancerDialogOpen(true);

    try {
      setIsLoadingFreelancers(true);

      const token = localStorage.getItem('adminToken');

      const response = await fetch(
        `${baseUrl}/api/admin/consultants/service/${order.serviceId}/available?consumeraddressid=${order.consumeraddressid}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (response.ok && result.success) {
        setFreelancers(result.data || []);
      } else {
        setFreelancers([]);
      }
    } catch (error) {
      console.error('Error fetching freelancers:', error);
      setFreelancers([]);
    } finally {
      setIsLoadingFreelancers(false);
    }
  };

  const handleAssignFreelancer = async () => {
    if (!assignOrder || !selectedFreelancer) return;

    try {
      setIsAssigning(true);

      const token = localStorage.getItem('adminToken');

      const response = await fetch(
        `${baseUrl}/api/admin/order/assign`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            orderid: assignOrder.orderId,
            consultantid: selectedFreelancer
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Freelancer assignment failed');
      }

      setIsFreelancerDialogOpen(false);
      setSelectedFreelancer(null);
      setAssignOrder(null);

      window.location.reload();

    } catch (error) {
      console.error('Freelancer assignment error:', error);
      alert(error instanceof Error ? error.message : 'Assignment failed');
    } finally {
      setIsAssigning(false);
    }
  };

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        setIsLoading(true);

        const token = localStorage.getItem('adminToken');
        if (!token) return;

        // 🔥 Get correct date range based on selected period
        const dateRange = getDateRangeForPeriod(selectedPeriod, customDateRange);

        const startDate = dateRange.from
          ? dateRange.from.toISOString().split('T')[0]
          : '';
        const endDate = dateRange.to
          ? dateRange.to.toISOString().split('T')[0]
          : '';

        const response = await fetch(
          `${baseUrl}/api/admin/orders?startdate=${startDate}&enddate=${endDate}`,
          {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (response.ok && data.success && Array.isArray(data.data)) {
          setOrders(data.data);
        } else {
          setOrders([]);
        }
      } catch (error) {
        console.error(error);
        setOrders([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchOrders();
  }, [selectedPeriod, customDateRange]); // 🔥 IMPORTANT
  useEffect(() => {
    setSearchTerm('');
  }, [selectedPeriod]);
  // 🔥 FILTER DATA BY PERIOD AND OTHER CRITERIA - THIS IS WHERE THE MAGIC HAPPENS
  const filteredOrders = useMemo(() => {
    let filtered = orders;

    // Search filter
    if (searchTerm) {
      const search = searchTerm.toLowerCase();

      filtered = filtered.filter(order =>
        String(order.orderId ?? '').toLowerCase().includes(search) ||
        (order.customerName?.toLowerCase() || '').includes(search) ||
        (order.serviceName?.toLowerCase() || '').includes(search) ||
        (order.category?.toLowerCase() || '').includes(search)
      );
    }


    // Dashboard status filter
    switch (statusFilter) {
      case 'unassigned':
        // consultantstatusid = 1 means Pending / Not Assigned
        filtered = filtered.filter(
          order => order.status?.toLowerCase() === 'unassigned' ||
            order.status?.toLowerCase() === 'unassigned'
        );
        break;

      case 'open':
        filtered = filtered.filter(order =>
          ['accepted', 'open'].includes(
            order.status?.toLowerCase()
          )
        );
        break;

      case 'completed':
        filtered = filtered.filter(
          order => order.status?.toLowerCase() === 'completed' ||
            order.status?.toLowerCase() === 'completed'
        );
        break;
        break;

      case 'all':
        break;

      default:
        filtered = filtered.filter(
          order => order.status?.toLowerCase() === statusFilter.toLowerCase()
        );
    }

    return filtered;
  }, [orders, searchTerm, statusFilter]);

  const canChangeFreelancer = (order: Order) => {
    const displayStatus = order.displaystatus
      ?.toLowerCase()
      .replace(/[-_\s]/g, '');

    return ['unassigned', 'assigned'].includes(displayStatus);
  };


  const [isGenerating, setIsGenerating] = useState(false);
  const handleGenerateInvoice = async (orderid: string) => {
    try {
      setIsGenerating(true);
      const token = localStorage.getItem("adminToken");
      if (!token) return;

      const response = await fetch(
        `${baseUrl}/api/admin/order/${orderid}/invoice`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to generate invoice");
      }

      const result = await response.json();

      if (result.success && result.data?.url) {
        const invoiceUrl = result.data.url;

        // Update original orders state
        setOrders((prevOrders) =>
          prevOrders.map((order) =>
            String(order.orderId) === String(orderid)
              ? { ...order, invoiceUrl: invoiceUrl }
              : order
          )
        );

        // Open generated PDF
        window.open(
          invoiceUrl,
          "_blank",
          "noopener,noreferrer"
        );

      } else {
        throw new Error("Invoice URL not returned by API");
      }

    } catch (error) {
      console.error("Invoice generation error:", error);
    } finally {
      setIsGenerating(false);
    }
  };



  // 🔥 CALCULATE PERIOD COMPARISON - COMPARES CURRENT VS PREVIOUS PERIOD
  const periodComparison = useMemo(() => {
    const currentRange = getDateRangeForPeriod(selectedPeriod, customDateRange);
    const currentData = filterDataByDateRange(orders, 'orderDate', currentRange);

    // Get previous period data for comparison
    let previousPeriod: TimePeriod = 'last-month';
    if (selectedPeriod === 'today') previousPeriod = 'yesterday';
    else if (selectedPeriod === 'this-week') previousPeriod = 'last-week';
    else if (selectedPeriod === 'this-month') previousPeriod = 'last-month';

    const previousRange = getDateRangeForPeriod(previousPeriod);
    const previousData = filterDataByDateRange(orders, 'orderDate', previousRange);

    return calculatePeriodComparison(currentData, previousData);
  }, [orders, selectedPeriod, customDateRange]);

  const getStatusBadge = (status: string) => {

    switch (status) {
      case 'completed':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100"><CheckCircle className="w-3 h-3 mr-1" />Completed</Badge>;
      case 'ongoing':
        return <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100"><Clock className="w-3 h-3 mr-1" />In Progress</Badge>;
      case 'assigned':
        return <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100"><Clock className="w-3 h-3 mr-1" />Assigned</Badge>;

      case 'cancelled':
        return <Badge variant="destructive"><AlertCircle className="w-3 h-3 mr-1" />Cancelled</Badge>;
      case 'rejected':
        return <Badge variant="destructive"><AlertCircle className="w-3 h-3 mr-1" />Rejected</Badge>;
      default:
        return <Badge variant="secondary"><Package className="w-3 h-3 mr-1" />Unassigned</Badge>;
    }
  };

  const getPaymentStatusBadge = (status: string) => {
    switch (status) {
      case 'paid':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Paid</Badge>;
      case 'refunded':
        return <Badge className="bg-orange-100 text-orange-800 hover:bg-orange-100">Refunded</Badge>;
      default:
        return <Badge variant="outline">Unpaid</Badge>;
    }
  };

  if (isLoading) {
    return (
      <ProtectedRoute>
        <AdminLayout>
          <div className="space-y-6">
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Order Details
            </h1>
            <div className="grid gap-4">
              {[1, 2, 3, 4].map((i) => (
                <Card key={i} className="bg-white/80 backdrop-blur-xl border-0 shadow-xl">
                  <CardContent className="p-6">
                    <div className="flex items-center space-x-4">
                      <div className="w-16 h-16 bg-gray-200 rounded-lg animate-pulse"></div>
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
              Order Details
            </h1>
            <Badge variant="outline" className="text-lg px-3 py-1">
              {filteredOrders.length} Orders
            </Badge>
          </div>

          {/* 🔥 PERIOD FILTER COMPONENT - THIS IS THE UI FOR SELECTING TIME PERIODS */}
          <PeriodFilter
            selectedPeriod={selectedPeriod}
            onPeriodChange={setSelectedPeriod}
            customDateRange={customDateRange}
            onCustomDateRangeChange={(from, to) => setCustomDateRange({ from, to })}
            showComparison={false}
            title="Filter Orders by Date"
            description="View orders placed during the selected period"
          />

          {/* Stats Cards */}
          <div className="grid gap-4 md:grid-cols-5">
            <Card className="bg-white/80 backdrop-blur-xl border-0 shadow-xl">
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <ShoppingCart className="h-8 w-8 text-blue-600" />
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{orders.length}</p>
                    <p className="text-sm text-gray-500">Total Orders</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white/80 backdrop-blur-xl border-0 shadow-xl">
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <UserX className="h-8 w-8 text-orange-600" />
                  <div>
                    <p className="text-2xl font-bold text-gray-900">
                      {orders.filter(o =>
                        !o.freelancerId || Number(o.freelancerId) === 0
                      ).length}
                    </p>
                    <p className="text-sm text-gray-500">Unassigned Orders</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white/80 backdrop-blur-xl border-0 shadow-xl">
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <Clock className="h-8 w-8 text-blue-600" />
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{orders.filter(o => o.status === 'open').length}</p>
                    <p className="text-sm text-gray-500">Open</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white/80 backdrop-blur-xl border-0 shadow-xl">
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <TrendingUp className="h-8 w-8 text-green-600" />
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{orders.filter(o => o.status === 'completed').length}</p>
                    <p className="text-sm text-gray-500">Completed</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white/80 backdrop-blur-xl border-0 shadow-xl">
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <IndianRupee className="h-8 w-8 text-green-600" />
                  <div>
                    <p className="text-2xl font-bold text-gray-900">
                      ₹
                      {orders
                        .filter(o => o.paymentStatus === 'paid' && o.iscancelled !== 'Cancelled') // ✅ both conditions
                        .reduce((sum, o) => sum + (Number(o.orderAmount) || 0), 0)
                        .toLocaleString('en-IN', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2
                        })}
                    </p>
                    <p className="text-sm text-gray-500">Total Value</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-white/80 backdrop-blur-xl border-0 shadow-xl">
            <CardHeader>
              <CardTitle>Additional Filters</CardTitle>
              <CardDescription>Search and filter order records</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <Label htmlFor="search">Search</Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      id="search"
                      placeholder="Search by order ID, customer, service, or category..."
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
                    <option value="unassigned">Unassigned</option>
                    <option value="open">Open</option>
                    <option value="completed">Completed</option>

                  </select>
                </div>
              </div>
            </CardContent>
          </Card>


          <div className="grid gap-4">
            {filteredOrders.map((order) => (
              <Card
                key={order.id}
                className="bg-white/80 backdrop-blur-xl border-0 shadow-xl hover:shadow-2xl transition-all duration-300"
              >
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="w-16 h-16 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                        <ShoppingCart className="h-8 w-8 text-white" />
                      </div>

                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">
                          {order.orderId}
                        </h3>

                        <p className="text-sm text-gray-600">
                          {order.serviceName}
                        </p>

                        <p className="text-sm text-gray-500">
                          Customer: {order.customerName}
                        </p>

                        <p className="text-sm text-gray-500">
                          Freelancer: {order.freelancerName}
                        </p>

                        <div className="flex items-center space-x-4 mt-1">
                          <p className="text-sm text-gray-500">
                            <Calendar className="w-3 h-3 inline mr-1" />
                            Ordered: {order.orderDate}
                          </p>

                          <p className="text-sm font-medium text-green-600">
                            <IndianRupee className="w-3 h-3 inline mr-1" />
                            ₹{order.orderAmount.toLocaleString()}
                          </p>

                          <p className="text-sm text-gray-500">
                            <ShoppingBag className="w-3 h-3 inline mr-1" />
                            {order?.items?.length ?? 0} items
                          </p>
                        </div>

                        <Badge variant="outline" className="text-xs mt-1">
                          {order.category}
                        </Badge>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3">
                      <div className="text-right">
                        {/* Order Status */}
                        {getStatusBadge(order.displaystatus)}

                        {/* Payment Status */}
                        <div className="mt-1">
                          {getPaymentStatusBadge(order.paymentStatus)}
                        </div>

                        {/* System Cancel Status */}
                        <div className="mt-1">
                          {order.iscancelled === "Cancelled" ? (
                            <Badge className="bg-red-100 text-red-700 hover:bg-red-100">
                              Cancelled
                            </Badge>
                          ) : (
                            <Badge variant="outline">
                              {order.iscancelled || "Active"}
                            </Badge>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col gap-2">
                        {canChangeFreelancer(order) && (
                          <Button
                            size="sm"
                            className="bg-blue-600 hover:bg-blue-700"
                            onClick={() => handleOpenAssignFreelancer(order)}
                          >
                            <User className="w-4 h-4 mr-2" />

                            {order.displaystatus?.toLowerCase() === 'assigned'
                              ? 'Change Freelancer'
                              : 'Assign Freelancer'}
                          </Button>
                        )}
                        {/* View Details */}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedOrder(order)}
                        >
                          <Eye className="w-4 h-4 mr-2" />
                          View Details
                        </Button>

                        {/* Invoice Actions - Only for Paid Orders */}


                        {(order.paymentStatus === "paid" && order.status === "completed") && (
                          order.invoiceUrl ? (
                            <Button
                              variant="outline"
                              size="icon"
                              title="Download Invoice PDF"
                              onClick={() => {
                                if (order.invoiceUrl) {
                                  window.open(
                                    order.invoiceUrl,
                                    "_blank",
                                    "noopener,noreferrer"
                                  );
                                }
                              }}
                            >
                              <FileText className="w-5 h-5 text-red-600" />
                            </Button>
                          ) : (
                            <Button
                              disabled={isGenerating}
                              variant="default"
                              size="sm"
                              onClick={() => handleGenerateInvoice(order.orderId)}
                            >
                              {isGenerating ? (
                                <>
                                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                  Generating Invoice...
                                </>
                              ) : (
                                'Generate Invoice'
                              )}
                            </Button>
                          )
                        )}


                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>


          {filteredOrders.length === 0 && (
            <Card className="bg-white/80 backdrop-blur-xl border-0 shadow-xl">
              <CardContent className="p-12 text-center">
                <ShoppingCart className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No orders found</h3>
                <p className="text-gray-500">Try adjusting your search, filters, or time period.</p>
              </CardContent>
            </Card>
          )}


          {/* Assign Freelancer Dialog */}
          <Dialog
            open={isFreelancerDialogOpen}
            onOpenChange={setIsFreelancerDialogOpen}
          >
            <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {assignOrder?.displaystatus?.toLowerCase() === 'assigned'
                    ? 'Change Freelancer'
                    : 'Assign Freelancer'}
                </DialogTitle>
                <DialogDescription>
                  {assignOrder?.displaystatus?.toLowerCase() === 'assigned'
                    ? 'Select a new freelancer for Order:'
                    : 'Select a freelancer for Order:'}
                  {' '}{assignOrder?.orderId}
                </DialogDescription>
              </DialogHeader>

              {isLoadingFreelancers ? (
                <div className="flex justify-center items-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                  <span className="ml-3">Loading freelancers...</span>
                </div>
              ) : freelancers.length === 0 ? (
                <div className="text-center py-12">
                  <User className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                  <p className="font-medium text-gray-700">
                    No freelancers available
                  </p>
                  <p className="text-sm text-gray-500 mt-1">
                    No active freelancers found in this city.
                  </p>
                </div>
              ) : (

                <div className="space-y-4">
                  <p className="text-sm text-gray-500">
                    {freelancers.length} freelancers available
                  </p>

                  {freelancers.map((freelancer) => (
                    <div
                      key={freelancer.consultantid}
                      onClick={() =>
                        setSelectedFreelancer(freelancer.consultantid)
                      }
                      className={`border rounded-xl p-4 cursor-pointer transition-all
        ${selectedFreelancer === freelancer.consultantid
                          ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-200'
                          : 'border-gray-200 hover:border-blue-400'
                        }`}
                    >
                      {/* Freelancer Details Row */}
                      <div className="flex flex-col sm:flex-row gap-4">

                        {/* Profile Picture */}
                        <div className="shrink-0">
                          {freelancer.profilepic ? (
                            <img
                              src={freelancer.profilepic}
                              alt={freelancer.alias || 'Freelancer'}
                              className="w-20 h-20 rounded-xl object-cover border"
                            />
                          ) : (
                            <div className="w-20 h-20 rounded-xl bg-gray-200 flex items-center justify-center">
                              <User className="w-10 h-10 text-gray-500" />
                            </div>
                          )}
                        </div>

                        {/* Freelancer Information */}
                        <div className="flex-1 min-w-0 space-y-2">

                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-semibold text-gray-900 text-lg">
                              {freelancer.alias || 'Freelancer'}
                            </h3>

                            <Badge variant="outline">
                              {freelancer.sex || 'N/A'}
                            </Badge>

                            <Badge className="bg-green-100 text-green-700">
                              Active
                            </Badge>
                          </div>

                          <p className="text-sm text-gray-600">
                            {freelancer.description || 'No description available'}
                          </p>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">

                            <div className="flex items-center gap-2 text-gray-600">
                              <User className="w-4 h-4" />
                              ID: {freelancer.consultantid}
                            </div>

                            <div className="flex items-center gap-2 text-gray-600">
                              <Clock className="w-4 h-4" />
                              Experience: {freelancer.experience ?? 0} years
                            </div>

                            <div className="flex items-center gap-2 text-gray-600">
                              <Phone className="w-4 h-4" />
                              {freelancer.phonenumber
                                ? `+91-${freelancer.phonenumber}`
                                : 'Phone unavailable'}
                            </div>

                            {/* Freelancer Address */}
                            <div className="flex items-start gap-2 text-gray-600 sm:col-span-2">
                              <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-blue-600" />
                              <div>
                                <span className="font-medium text-gray-700">Address: </span>
                                <span>
                                  {formatAddress(
                                    freelancer.address,
                                    freelancer.city,
                                    freelancer.state,
                                    freelancer.zipcode
                                  ) || 'Address not available'}
                                </span>
                              </div>
                            </div>

                          </div>
                        </div>

                        {/* Selection Indicator */}
                        <div className="flex items-start justify-end shrink-0">
                          {selectedFreelancer === freelancer.consultantid ? (
                            <Badge className="bg-blue-600">
                              <CheckCircle className="w-3 h-3 mr-1" />
                              Selected
                            </Badge>
                          ) : (
                            <Badge variant="outline">
                              Select
                            </Badge>
                          )}
                        </div>

                      </div>


                      {/* Upcoming Assigned Orders */}
                      <div className="mt-4 pt-4 border-t border-gray-200">

                        <div className="flex items-center justify-between mb-3">
                          <h4 className="font-semibold text-gray-800 flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-orange-600" />
                            Upcoming Assigned Orders
                          </h4>

                          <Badge
                            variant="outline"
                            className={
                              freelancer.upcomingorders?.length > 0
                                ? 'bg-orange-50 text-orange-700 border-orange-200'
                                : 'bg-green-50 text-green-700 border-green-200'
                            }
                          >
                            {freelancer.upcomingorders?.length || 0} Orders
                          </Badge>
                        </div>

                        {freelancer.upcomingorders?.length > 0 ? (

                          <div className="space-y-3">

                            {freelancer.upcomingorders.map((order, index) => (

                              <div
                                key={`${order.orderid}-${index}`}
                                className="bg-orange-50 border border-orange-200 rounded-lg p-3"
                              >

                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">

                                  <div className="flex items-center gap-2">
                                    <ShoppingCart className="w-4 h-4 text-orange-600" />

                                    <span className="font-semibold text-gray-900">
                                      Order #{order.ordernumber || order.orderid}
                                    </span>
                                  </div>

                                  <Badge className="bg-orange-100 text-orange-700 hover:bg-orange-100">
                                    Upcoming
                                  </Badge>

                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 text-sm">

                                  <div className="flex items-center gap-2 text-gray-700">
                                    <Calendar className="w-4 h-4 text-blue-600 shrink-0" />

                                    <div>
                                      <span className="text-gray-500">Date: </span>
                                      <span className="font-medium">
                                        {order.date || 'N/A'}
                                      </span>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2 text-gray-700">
                                    <Clock className="w-4 h-4 text-blue-600 shrink-0" />

                                    <div>
                                      <span className="text-gray-500">Time: </span>
                                      <span className="font-medium">
                                        {order.time || 'N/A'}
                                      </span>
                                    </div>
                                  </div>

                                  <div className="flex items-start gap-2 text-gray-700 sm:col-span-2">
                                    <MapPin className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />

                                    <div>
                                      <span className="text-gray-500">Service Location: </span>
                                      <span className="font-medium">
                                        {order.location || 'Location not available'}
                                      </span>
                                    </div>
                                  </div>

                                </div>

                              </div>

                            ))}

                          </div>

                        ) : (

                          <div className="bg-green-50 border border-green-200 rounded-lg p-3 flex items-center gap-2">
                            <CheckCircle className="w-4 h-4 text-green-600" />
                            <span className="text-sm text-green-700">
                              No upcoming assigned orders.
                            </span>
                          </div>

                        )}

                      </div>


                    </div>
                  ))}
                </div>

              )}

              {/* Assign Button */}
              <div className="flex justify-between gap-3 pt-4 border-t">

                <div>
                  {assignOrder?.freelancerId && (
                    <Button
                      variant="destructive"
                      disabled={isAssigning}
                      onClick={handleRemoveFreelancer}
                    >
                      {isAssigning ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <UserX className="w-4 h-4 mr-2" />
                      )}
                      Remove Freelancer
                    </Button>
                  )}
                </div>

                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    disabled={isAssigning}
                    onClick={() => setIsFreelancerDialogOpen(false)}
                  >
                    Cancel
                  </Button>

                  <Button
                    disabled={!selectedFreelancer || isAssigning}
                    onClick={handleAssignFreelancer}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    {isAssigning ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="w-4 h-4 mr-2" />
                        {assignOrder?.freelancerId
                          ? 'Change Freelancer'
                          : 'Assign Freelancer'}
                      </>
                    )}
                  </Button>
                </div>

              </div>
            </DialogContent>
          </Dialog>


          {/* Detail Modal */}
          <Dialog open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
            <DialogContent className="sm:max-w-4xl">
              <DialogHeader>
                <DialogTitle>Order Details</DialogTitle>
                <DialogDescription>
                  Complete information about the order
                </DialogDescription>
              </DialogHeader>

              {selectedOrder && (
                <div className="space-y-6 max-h-[80vh] overflow-y-auto">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="font-medium text-gray-900 mb-3">Order Information</h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-500">Order ID:</span>
                          <span className="font-mono font-medium">{selectedOrder.orderId}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Category:</span>
                          <span className="font-medium">{selectedOrder.category}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Service:</span>
                          <span className="font-medium">{selectedOrder.serviceName}</span>
                        </div>

                        <div className="flex justify-between items-start">
                          <span className="text-gray-500">Total Amount:</span>

                          <div className="text-right">
                            <div className="font-semibold text-green-600 text-base">
                              ₹{selectedOrder.orderAmount.toLocaleString()}
                            </div>

                            <div className="mt-1 space-y-0.5 text-xs text-gray-500">
                              <div>Service Fee: ₹{selectedOrder.servicefee?.toLocaleString() ?? 0}</div>
                              <div>Item Fee: ₹{selectedOrder.itemfee?.toLocaleString() ?? 0}</div>
                              <div>Portal Fee: ₹{selectedOrder.portalfee?.toLocaleString() ?? 0}</div>
                            </div>
                          </div>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Created at:</span>
                          <span>{selectedOrder.orderDate}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Service Date:</span>
                          <span>{selectedOrder.deliveryDate}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Payment Status:</span>
                          <span className="font-medium text-green-600">{selectedOrder.paymentStatus}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Order Status:</span>
                          <span className="font-medium text-green-600">{getStatusBadge(selectedOrder.displaystatus)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">System Status:</span>
                          <span className="font-medium text-red-600">{selectedOrder.iscancelled}</span>
                        </div>

                      </div>
                    </div>

                    <div>
                      <h4 className="font-medium text-gray-900 mb-3">Participants</h4>

                      <div className="space-y-4 text-sm">

                        {/* ✅ CUSTOMER BLOCK */}
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                          <p className="text-xs font-semibold text-blue-600 mb-2 uppercase">
                            Customer
                          </p>

                          <div className="space-y-1">
                            <div className="flex justify-between">
                              <span className="text-gray-500">Name:</span>
                              <span className="font-medium text-gray-900">
                                {selectedOrder.customerName}
                              </span>
                            </div>

                            <div className="flex justify-between">
                              <span className="text-gray-500">Email:</span>
                              <span className="text-gray-700">
                                {selectedOrder.customerEmail}
                              </span>
                            </div>
                          </div>
                        </div>
                        {/* ✅ CUSTOMER ADDRESS BLOCK */}
                        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                          <p className="text-xs font-semibold text-gray-600 mb-2 uppercase">
                            Address Details
                          </p>

                          <div className="space-y-2 text-sm text-gray-700">

                            {/* Contact Person */}
                            <div className="flex justify-between">
                              <span className="text-gray-500">Contact Person:</span>
                              <span className="font-medium">
                                {selectedOrder?.contactPerson || selectedOrder?.customerName || 'N/A'}
                              </span>
                            </div>

                            {/* Contact Number */}
                            <div className="flex justify-between">
                              <span className="text-gray-500">Contact No:</span>
                              <span className="font-medium">
                                {selectedOrder?.contactNumber || 'N/A'}
                              </span>
                            </div>

                            {/* Address */}
                            <div>
                              <span className="text-gray-500 block mb-1">Address:</span>
                              <p className="text-gray-800">
                                {selectedOrder?.customerAddress || 'N/A'}
                              </p>
                            </div>

                          </div>
                        </div>
                        {/* ✅ FREELANCER BLOCK */}
                        <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                          <p className="text-xs font-semibold text-green-600 mb-2 uppercase">
                            Freelancer
                          </p>

                          <div className="space-y-1">
                            <div className="flex justify-between">
                              <span className="text-gray-500">Name:</span>
                              <span className="font-medium text-gray-900">
                                {selectedOrder.freelancerName}
                              </span>
                            </div>

                            <div className="flex justify-between">
                              <span className="text-gray-500">Phone:</span>
                              <span className="font-medium text-gray-700">
                                {selectedOrder.freelancerPhonenumber}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-500">Email:</span>
                              <span className="font-medium text-gray-700">
                                {selectedOrder.freelancerEmail}
                              </span>
                            </div>
                            {/* Freelancer Address */}
                            <div className="pt-2 border-t border-green-200">
                              <div className="flex items-start gap-2">
                                <MapPin className="w-4 h-4 mt-0.5 text-green-600 shrink-0" />

                                <div>
                                  <p className="text-gray-500 mb-1">Address:</p>
                                  <p className="font-medium text-gray-800">
                                    {formatAddress(
                                      selectedOrder.freelancerAddress,
                                      selectedOrder.freelancerCity,
                                      selectedOrder.freelancerState,
                                      selectedOrder.freelancerZipcode
                                    ) || 'Address not available'}
                                  </p>
                                </div>
                              </div>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-500">Status:</span>
                              <span className="font-medium text-green-600">
                                {selectedOrder.status}
                              </span>
                            </div>

                          </div>
                        </div>

                      </div>
                    </div>
                  </div>

                  {/* <div>
                    <h4 className="font-medium text-gray-900 mb-2">Description</h4>
                    <p className="text-gray-700 text-sm bg-gray-50 p-3 rounded-lg">{selectedOrder.description}</p>
                  </div> */}

                  {/* Order Items Section */}
                  <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                    <h4 className="font-medium text-gray-900 mb-4 flex items-center">
                      <ShoppingBag className="w-4 h-4 mr-2 text-blue-600" />
                      Order Items ({selectedOrder?.items?.length ?? 0} items)
                    </h4>
                    <div className="space-y-3">
                      {selectedOrder?.items?.map((item, index) => (
                        <div key={index} className="bg-white p-4 rounded-lg border border-blue-100 shadow-sm">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center space-x-3">
                              <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center">
                                <Package className="h-5 w-5 text-white" />
                              </div>
                              <div>
                                <h5 className="font-semibold text-gray-900">{item.itemname}</h5>
                                <div className="flex items-center space-x-4 text-xs text-gray-500">
                                  <span className="flex items-center">
                                    <Hash className="w-3 h-3 mr-1" />
                                    ID: {item.itemid}
                                  </span>
                                  <span className="flex items-center">
                                    <Scale className="w-3 h-3 mr-1" />
                                    {item.measurement}
                                  </span>
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-lg font-bold text-green-600">₹{item.price.toFixed(2)}</div>
                              <div className="text-xs text-gray-500">per {item.measurement}</div>
                            </div>
                          </div>
                          <div className="flex items-center justify-between bg-gray-50 p-2 rounded">
                            <div className="flex items-center space-x-2">
                              <span className="text-sm text-gray-600">Quantity:</span>
                              <Badge variant="outline" className="bg-white">{item.quantity}</Badge>
                            </div>
                            <div className="flex items-center space-x-2">
                              <span className="text-sm text-gray-600">Subtotal:</span>
                              <span className="font-semibold text-gray-900">₹{(item.price).toFixed(2)}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Order Total */}
                    <div className="mt-4 pt-4 border-t border-blue-200">
                      <div className="flex justify-between items-center">
                        <span className="text-lg font-semibold text-gray-900">Order Total:</span>
                        <span className="text-2xl font-bold text-green-600">
                          ₹{
                            (
                              selectedOrder?.items?.reduce(
                                (total, item) =>
                                  total + (item?.price ?? 0),
                                0
                              ) ?? 0
                            ).toFixed(2)
                          }
                        </span>
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        Total of {
                          selectedOrder?.items?.reduce(
                            (total, item) => total + (item?.quantity ?? 0),
                            0
                          ) ?? 0
                        } items
                      </div>
                    </div>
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