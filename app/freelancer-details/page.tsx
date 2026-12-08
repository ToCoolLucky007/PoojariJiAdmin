'use client';

import { useState, useEffect, useMemo } from 'react';
import AdminLayout from '@/components/AdminLayout';
import ProtectedRoute from '@/components/ProtectedRoute';
import PeriodFilter from '@/components/PeriodFilter';
import FreelancerDetailModal from '@/components/FreelancerDetailModal';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Search,
  Eye,
  XCircle,
  Calendar,
  User,
  Mail,
  Phone,
  MapPin,
  Star,
  Briefcase,
  Clock,
  TrendingUp,
  Users,
  CheckCircle,
  AlertCircle,
  UserCheck,
  Globe,
  Sparkles,
  FileCheck
} from 'lucide-react';
import { TimePeriod, getDateRangeForPeriod, filterDataByDateRange, calculatePeriodComparison } from '@/lib/date-utils';

interface Service {
  name: string;
  price: number;        // Amount freelancer receives
  commission: number;   // Platform commission
  servicefee: number;  // Customer pays
  location: string;
  duration: string;
}

interface Freelancer {
  id: string;
  consultantid: string;
  name: string;
  email: string;
  phone: string;
  location: string;
  profileImage: string;
  experience: string;
  rating: number;
  completedProjects: number;
  joinedDate: string;
  lastActive: string;
  status: 'active' | 'inactive';
  profile: 'approved' | 'pending' | 'rejected' | 'not submitted';
  profileapproved: 'pending' | 'approved' | 'rejected';
  docapproved: 'pending' | 'approved' | 'rejected';
  bio: string;
  profileCompleted: boolean;
  languages: string[];
  rituals: string[];
  services: Service[];
  identificationNumber: string;
  idType: string;
  pan: string;
  idDocument: string;
  idDocumentFrontImage: string;
  idDocumentBackImage: string;
}



export default function FreelancerDetailsPage() {
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  const [freelancers, setFreelancers] = useState<Freelancer[]>([]);
  const [selectedFreelancer, setSelectedFreelancer] = useState<Freelancer | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [profileFilter, setProfileFilter] = useState<string>('all');
  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
  // Period filtering state
  const [selectedPeriod, setSelectedPeriod] = useState<TimePeriod>('this-month');
  const [customDateRange, setCustomDateRange] = useState<{ from?: Date; to?: Date }>({});


  const fetchFreelancers = async (
    page = currentPage,
    search = searchTerm
  ) => {
    try {
      setIsLoading(true);

      const token = localStorage.getItem('adminToken');

      if (!token) {
        console.warn('No admin token found');
        setFreelancers([]);
        setTotalCount(0);
        return;
      }

      const currentRange = getDateRangeForPeriod(
        selectedPeriod,
        customDateRange
      );

      const startDate = new Date(currentRange.from)
        .toISOString()
        .split('T')[0];

      const endDate = new Date(currentRange.to)
        .toISOString()
        .split('T')[0];

      const params = new URLSearchParams({
        vsub: '1',
        startdate: startDate,
        enddate: endDate,
        page: String(page),
        limit: String(itemsPerPage),
        search: search.trim()
      });

      const response = await fetch(
        `${baseUrl}/api/admin/consultants?${params.toString()}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (response.ok && data.success && Array.isArray(data.data)) {
        setFreelancers(data.data);
        setTotalCount(data.pagination?.totalRecords ?? 0);
        setCurrentPage(data.pagination?.page ?? page);
      } else {
        console.error(
          'Failed to fetch consultants:',
          data.message || 'Unknown error'
        );
        setFreelancers([]);
        setTotalCount(0);
      }
    } catch (error) {
      console.error('Error fetching consultants:', error);
      setFreelancers([]);
      setTotalCount(0);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
    fetchFreelancers(1, searchTerm);
  }, [selectedPeriod, customDateRange]);

  // Filter data by period and other criteria
  const filteredFreelancers = freelancers;
  const handleSearch = () => {
    setCurrentPage(1);
    fetchFreelancers(1, searchTerm);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    fetchFreelancers(page, searchTerm);
  };
  const PaginationControls = () => {
    if (totalPages <= 1) return null;

    const startPage = Math.max(
      1,
      Math.min(currentPage - 2, totalPages - 4)
    );

    const endPage = Math.min(totalPages, startPage + 4);

    const pages = Array.from(
      { length: endPage - startPage + 1 },
      (_, index) => startPage + index
    );

    return (
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-white rounded-lg shadow">
        <p className="text-sm text-gray-600">
          Showing <strong>{startIndex}</strong> to{' '}
          <strong>{endIndex}</strong> of{' '}
          <strong>{totalCount}</strong> freelancers
        </p>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={currentPage === 1}
            onClick={() => handlePageChange(currentPage - 1)}
          >
            Previous
          </Button>

          {pages.map((page) => (
            <Button
              key={page}
              variant={currentPage === page ? 'default' : 'outline'}
              size="sm"
              onClick={() => handlePageChange(page)}
            >
              {page}
            </Button>
          ))}

          <Button
            variant="outline"
            size="sm"
            disabled={currentPage === totalPages}
            onClick={() => handlePageChange(currentPage + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    );
  };
  const totalPages = Math.ceil(totalCount / itemsPerPage);

  const startIndex =
    totalCount === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;

  const endIndex = Math.min(
    currentPage * itemsPerPage,
    totalCount
  );

  const handleActionComplete = () => {
    // Refresh the data after an action is completed
    fetchFreelancers();
  };
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Active</Badge>;
      case 'inactive':
        return <Badge variant="secondary">Inactive</Badge>;
      default:
        return <Badge variant="outline">Pending</Badge>;
    }
  };
  const handleCommissionUpdate = async (
    consultantId: string,
    commission: number
  ) => {
    const token = localStorage.getItem('adminToken');

    const response = await fetch(
      `${baseUrl}/api/admin/consultant/commission/update`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          consultantid: consultantId,
          servicecommission: commission,
        }),
      }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || 'Commission update failed');
    }

    // Refresh freelancer list
    await fetchFreelancers(currentPage, searchTerm);

    // Refresh selected freelancer profile data
    const refreshResponse = await fetch(
      `${baseUrl}/api/admin/consultants?${new URLSearchParams({
        vsub: '1',
        startdate: new Date(
          getDateRangeForPeriod(selectedPeriod, customDateRange).from
        ).toISOString().split('T')[0],
        enddate: new Date(
          getDateRangeForPeriod(selectedPeriod, customDateRange).to
        ).toISOString().split('T')[0],
        page: String(currentPage),
        limit: String(itemsPerPage),
        search: searchTerm.trim(),
      })}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const refreshedData = await refreshResponse.json();

    if (refreshResponse.ok && refreshedData.success) {
      const updatedFreelancer = refreshedData.data.find(
        (f: Freelancer) => f.consultantid === consultantId
      );

      if (updatedFreelancer) {
        setSelectedFreelancer(updatedFreelancer);
      }
    }
  };
  const getProfileBadge = (profileStatus: string) => {
    switch (profileStatus) {
      case 'approved':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
          <UserCheck className="w-3 h-3 mr-1" /><CheckCircle className="w-3 h-3 mr-1" />
          Approved
        </Badge>;
      case 'rejected':
        return <Badge variant="destructive">
          <UserCheck className="w-3 h-3 mr-1" /> <XCircle className="w-3 h-3 mr-1" />
          Rejected
        </Badge>;
      case 'pending':
        return <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">
          <UserCheck className="w-3 h-3 mr-1" /><Clock className="w-3 h-3 mr-1" />
          Pending
        </Badge>;
      default:
        return <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">
          <UserCheck className="w-3 h-3 mr-1" /><Clock className="w-3 h-3 mr-1" />
          Not Submitted
        </Badge>;
    }
  };

  const getDocBadge = (profile: string) => {
    switch (profile) {
      case 'approved':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100"><FileCheck className="w-3 h-3 mr-1" /><CheckCircle className="w-3 h-3 mr-1" /> Approved</Badge>;
      case 'rejected':
        return <Badge variant="destructive"><FileCheck className="w-3 h-3 mr-1" /><XCircle className="w-3 h-3 mr-1" /> Rejected</Badge>;
      default:
        return <Badge variant="secondary" className="bg-orange-50 text-orange-700 border-orange-200"><FileCheck className="w-3 h-3 mr-1" /><Clock className="w-3 h-3 mr-1" /> Pending</Badge>;
    }
  };
  // Calculate stats for filtered data
  const totalFreelancers = filteredFreelancers.length;
  const approvedProfiles = filteredFreelancers.filter(f => f.profile === 'approved').length;
  const approvalRate = totalFreelancers > 0 ? Math.round((approvedProfiles / totalFreelancers) * 100) : 0;

  if (isLoading) {
    return (
      <ProtectedRoute>
        <AdminLayout>
          <div className="space-y-6">
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Freelancer Details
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
              Freelancer Details
            </h1>
            <Badge variant="outline" className="text-lg px-3 py-1">
              {filteredFreelancers.length} Freelancers
            </Badge>
          </div>




          <Card className="bg-white/80 backdrop-blur-xl border-0 shadow-xl">
            <CardHeader>
              <CardTitle>Additional Filters</CardTitle>
              <CardDescription>Search and filter freelancer profiles</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <Label htmlFor="search">Search</Label>

                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />

                      <Input
                        id="search"
                        placeholder="Search by freelancer name..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSearch();
                        }}
                        className="pl-10"
                      />
                    </div>

                    <Button onClick={handleSearch}>
                      <Search className="w-4 h-4 mr-2" />
                      Search
                    </Button>

                    <Button
                      variant="outline"
                      onClick={() => {
                        setSearchTerm('');
                        setCurrentPage(1);
                        fetchFreelancers(1, '');
                      }}
                    >
                      <XCircle className="w-4 h-4 mr-2" />
                      Clear
                    </Button>
                  </div>
                </div>


              </div>
            </CardContent>
          </Card>
          <PaginationControls />
          <div className="grid gap-4">
            {filteredFreelancers.map((freelancer) => (
              <Card key={freelancer.id} className="bg-white/80 backdrop-blur-xl border-0 shadow-xl hover:shadow-2xl transition-all duration-300">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <img
                        src={freelancer.profileImage}
                        alt={freelancer.name}
                        className="w-16 h-16 rounded-full object-cover border-2 border-gray-200"
                      />
                      <div>
                        <div className="flex items-center space-x-2 mb-1">
                          <h3 className="text-lg font-semibold text-gray-900">{freelancer.name}</h3>
                          {getProfileBadge(freelancer.profileapproved)}
                          {getDocBadge(freelancer.docapproved)}
                        </div>
                        <p className="text-sm text-gray-600">{freelancer.email}</p>
                        <p className="text-sm text-gray-500">
                          <MapPin className="w-3 h-3 inline mr-1" />
                          {freelancer.location}
                        </p>
                        <div className="flex items-center space-x-4 mt-1">
                          <div className="flex items-center">
                            <Star className="w-4 h-4 text-yellow-500 mr-1" />
                            <span className="text-sm font-medium">{freelancer.rating}</span>
                          </div>
                          <span className="text-sm text-gray-500">{freelancer.completedProjects} orders</span>
                          <span className="text-sm font-medium text-green-600"> {freelancer.services?.length ?? 0} services</span>
                        </div>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {freelancer.languages.slice(0, 3).map((language) => (
                            <Badge key={language} variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">{language}</Badge>
                          ))}
                          {freelancer.languages.length > 3 && (
                            <Badge variant="outline" className="text-xs">+{freelancer.languages.length - 3} more</Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      {getStatusBadge(freelancer.status)}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedFreelancer(freelancer)}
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

          <PaginationControls />
          {filteredFreelancers.length === 0 && (
            <Card className="bg-white/80 backdrop-blur-xl border-0 shadow-xl">
              <CardContent className="p-12 text-center">
                <User className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No freelancers found</h3>
                <p className="text-gray-500">Try adjusting your search, filters, or time period.</p>
              </CardContent>
            </Card>
          )}

          {/* Profile Detail Modal */}
          <FreelancerDetailModal
            profile={selectedFreelancer}
            isOpen={!!selectedFreelancer}
            onClose={() => setSelectedFreelancer(null)}
            title="Freelancer Profile"
            description="Detailed information about the freelancer"
            showActions={false}
            profileType="freelancer"
            onCommissionUpdate={handleCommissionUpdate}
          />
        </div>
      </AdminLayout>
    </ProtectedRoute>
  );
}