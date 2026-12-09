
'use client';

import { useCallback, useEffect, useState } from 'react';
import AdminLayout from '@/components/AdminLayout';
import ProtectedRoute from '@/components/ProtectedRoute';

import {
    Card,
    CardContent,
    CardHeader,
    CardTitle
} from '@/components/ui/card';

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from '@/components/ui/table';

import {
    Badge
} from '@/components/ui/badge';

import {
    Button
} from '@/components/ui/button';

import {
    Input
} from '@/components/ui/input';

import {
    Label
} from '@/components/ui/label';

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from '@/components/ui/select';

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle
} from '@/components/ui/dialog';

import {
    RefreshCw,
    Search,
    Mail,
    CheckCircle,
    Clock,
    AlertCircle,
    Loader2,
    Eye,
    RotateCcw,
    ChevronLeft,
    ChevronRight
} from 'lucide-react';

interface EmailJob {
    id: number;
    recipient: string;
    cc?: string | null;
    bcc?: string | null;
    subject: string;
    status: string;
    priority: number;
    attempts: number;
    max_attempts: number;
    scheduled_at: string;
    created_at: string;
    sent_at?: string | null;
    provider_message_id?: string | null;
    error_message?: string | null;
}

interface EmailAttempt {
    id: number;
    job_id: number;
    attempt_number: number;
    status: string;
    error_message?: string | null;
    provider_message_id?: string | null;
    started_at: string;
    finished_at?: string | null;
}

interface Pagination {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

interface EmailStats {
    total: number;
    sent: number;
    pending: number;
    processing: number;
    failed: number;
}

const API_BASE =
    process.env.NEXT_PUBLIC_API_BASE_URL || '';

const PAGE_SIZE = 10;

const statusColors: Record<string, string> = {
    sent: 'bg-green-100 text-green-700 border-green-200',
    pending: 'bg-yellow-100 text-yellow-700 border-yellow-200',
    processing: 'bg-blue-100 text-blue-700 border-blue-200',
    failed: 'bg-red-100 text-red-700 border-red-200'
};

const formatDate = (value?: string | null) => {
    if (!value) return '-';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return '-';

    return date.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
};

const getStatusBadge = (status: string) => (
    <Badge
        variant="outline"
        className={
            statusColors[status?.toLowerCase()] ||
            'bg-gray-100 text-gray-700'
        }
    >
        {status?.toUpperCase() || 'UNKNOWN'}
    </Badge>
);

export default function EmailMonitoringPage() {

    const [jobs, setJobs] = useState<EmailJob[]>([]);
    const [stats, setStats] = useState<EmailStats>({
        total: 0,
        sent: 0,
        pending: 0,
        processing: 0,
        failed: 0
    });

    const [pagination, setPagination] = useState<Pagination>({
        page: 1,
        limit: PAGE_SIZE,
        total: 0,
        totalPages: 0
    });

    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('all');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [retryingId, setRetryingId] = useState<number | null>(null);

    const [selectedJob, setSelectedJob] =
        useState<EmailJob | null>(null);

    const [attempts, setAttempts] =
        useState<EmailAttempt[]>([]);

    const [detailLoading, setDetailLoading] = useState(false);
    const [message, setMessage] = useState('');

    const getHeaders = () => {
        const token = localStorage.getItem('adminToken');

        return {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
        };
    };

    const getJson = async (response: Response) => {
        const result = await response.json();

        if (!response.ok || result.success === false) {
            throw new Error(
                result.message || 'Request failed'
            );
        }

        return result;
    };


    const fetchJobs = useCallback(async (
        page = 1,
        showLoader = true
    ) => {
        try {
            if (showLoader) setLoading(true);

            const params = new URLSearchParams({
                page: String(page),
                limit: String(PAGE_SIZE)
            });

            if (status !== 'all') {
                params.append('status', status);
            }

            if (search.trim()) {
                params.append('search', search.trim());
            }

            if (startDate) {
                params.append('startdate', startDate);
            }

            if (endDate) {
                params.append('enddate', endDate);
            }

            const response = await fetch(
                `${API_BASE}/api/admin/email/jobs?${params.toString()}`,
                {
                    headers: getHeaders()
                }
            );

            const result = await getJson(response);

            console.log('Email Jobs API Response:', result);

            // Support direct and nested response structures
            const responseData = result.data;

            const jobsData = Array.isArray(responseData)
                ? responseData
                : Array.isArray(responseData?.data)
                    ? responseData.data
                    : [];

            const paginationData =
                responseData?.pagination ||
                result.pagination ||
                {};

            setJobs(jobsData);

            setPagination({
                page: Number(paginationData.page) || page,
                limit: Number(paginationData.limit) || PAGE_SIZE,
                total: Number(paginationData.total ?? paginationData.totalCount) || 0,
                totalPages: Number(paginationData.totalPages) ||
                    Math.ceil(
                        (Number(paginationData.total ?? paginationData.totalCount) || 0) /
                        PAGE_SIZE
                    )
            });

        } catch (error: any) {
            console.error('Fetch email jobs error:', error);
            setMessage(error.message || 'Unable to load email jobs');
            setJobs([]);
        } finally {
            setLoading(false);
        }
    }, [status, search, startDate, endDate]);


    const fetchStats = useCallback(async () => {

        try {

            const statuses = [
                'all',
                'sent',
                'pending',
                'processing',
                'failed'
            ];

            const results = await Promise.all(
                statuses.map(async item => {

                    const params = new URLSearchParams({
                        page: '1',
                        limit: '1'
                    });

                    if (item !== 'all') {
                        params.append('status', item);
                    }

                    const response = await fetch(
                        `${API_BASE}/api/admin/email/jobs?${params}`,
                        {
                            headers: getHeaders()
                        }
                    );

                    const result = await getJson(response);

                    const paginationData =
                        result.data?.pagination ||
                        result.pagination ||
                        {};

                    return Number(
                        paginationData.total ?? paginationData.totalCount
                    ) || 0;
                })
            );

            setStats({
                total: results[0],
                sent: results[1],
                pending: results[2],
                processing: results[3],
                failed: results[4]
            });

        } catch (error) {
            console.error('Email stats error:', error);
        }

    }, []);

    const refreshData = async () => {

        setRefreshing(true);
        setMessage('');

        await Promise.all([
            fetchJobs(pagination.page, false),
            fetchStats()
        ]);

        setRefreshing(false);
    };

    useEffect(() => {

        const timer = setTimeout(() => {
            fetchJobs(1);
        }, 400);

        return () => clearTimeout(timer);

    }, [fetchJobs]);

    useEffect(() => {
        fetchStats();
    }, [fetchStats]);

    const viewDetails = async (job: EmailJob) => {

        setSelectedJob(job);
        setAttempts([]);
        setDetailLoading(true);

        try {

            const [jobResponse, attemptsResponse] =
                await Promise.all([
                    fetch(
                        `${API_BASE}/api/admin/email/jobs/${job.id}`,
                        { headers: getHeaders() }
                    ),
                    fetch(
                        `${API_BASE}/api/admin/email/jobs/${job.id}/attempts`,
                        { headers: getHeaders() }
                    )
                ]);

            const jobResult = await getJson(jobResponse);
            const attemptsResult = await getJson(attemptsResponse);

            setSelectedJob(jobResult.data || job);
            setAttempts(attemptsResult.data || []);

        } catch (error: any) {

            setMessage(
                error.message || 'Unable to load email details'
            );

        } finally {
            setDetailLoading(false);
        }
    };

    const retryEmail = async (job: EmailJob) => {

        const confirmed = window.confirm(
            `Are you sure you want to retry this email?\n\nRecipient: ${job.recipient}\nSubject: ${job.subject}`
        );

        if (!confirmed) return;

        try {

            setRetryingId(job.id);
            setMessage('');

            const response = await fetch(
                `${API_BASE}/api/admin/email/jobs/${job.id}/retry`,
                {
                    method: 'POST',
                    headers: getHeaders()
                }
            );

            const result = await getJson(response);

            setMessage(
                result.message || 'Email queued for retry successfully'
            );

            await refreshData();

            if (selectedJob?.id === job.id) {
                await viewDetails(job);
            }

        } catch (error: any) {

            setMessage(
                error.message || 'Unable to retry email'
            );

        } finally {
            setRetryingId(null);
        }
    };

    const StatCard = ({
        title,
        value,
        icon: Icon,
        color
    }: {
        title: string;
        value: number;
        icon: any;
        color: string;
    }) => (
        <Card>
            <CardContent className="p-5">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-sm text-muted-foreground">
                            {title}
                        </p>
                        <h3 className="text-2xl font-bold mt-2">
                            {value.toLocaleString('en-IN')}
                        </h3>
                    </div>

                    <div className={`rounded-full p-3 ${color}`}>
                        <Icon className="h-5 w-5" />
                    </div>
                </div>
            </CardContent>
        </Card>
    );

    return (
        <ProtectedRoute>
            <AdminLayout>

                <div className="space-y-6 p-4 md:p-6">

                    {/* Page Header */}

                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">

                        <div>
                            <h1 className="text-2xl font-bold">
                                Email Monitoring
                            </h1>

                            <p className="text-sm text-muted-foreground mt-1">
                                Monitor email delivery, pending jobs and failures.
                            </p>
                        </div>

                        <Button
                            variant="outline"
                            onClick={refreshData}
                            disabled={refreshing}
                        >
                            <RefreshCw
                                className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''
                                    }`}
                            />
                            Refresh
                        </Button>

                    </div>

                    {/* Messages */}

                    {message && (
                        <div className="rounded-md border p-3 text-sm">
                            {message}
                            <button
                                className="float-right font-semibold"
                                onClick={() => setMessage('')}
                            >
                                ×
                            </button>
                        </div>
                    )}

                    {/* Statistics */}

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">

                        <StatCard
                            title="Total Emails"
                            value={stats.total}
                            icon={Mail}
                            color="bg-gray-100 text-gray-700"
                        />

                        <StatCard
                            title="Sent"
                            value={stats.sent}
                            icon={CheckCircle}
                            color="bg-green-100 text-green-700"
                        />

                        <StatCard
                            title="Pending"
                            value={stats.pending}
                            icon={Clock}
                            color="bg-yellow-100 text-yellow-700"
                        />

                        <StatCard
                            title="Processing"
                            value={stats.processing}
                            icon={Loader2}
                            color="bg-blue-100 text-blue-700"
                        />

                        <StatCard
                            title="Failed"
                            value={stats.failed}
                            icon={AlertCircle}
                            color="bg-red-100 text-red-700"
                        />

                    </div>

                    {/* Filters */}

                    <Card>

                        <CardHeader>
                            <CardTitle className="text-lg">
                                Email Queue
                            </CardTitle>
                        </CardHeader>

                        <CardContent className="space-y-4">

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">

                                <div className="lg:col-span-2">
                                    <Label>Search</Label>

                                    <div className="relative mt-1">
                                        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />

                                        <Input
                                            className="pl-9"
                                            placeholder="Job ID, recipient or subject"
                                            value={search}
                                            onChange={e =>
                                                setSearch(e.target.value)
                                            }
                                        />
                                    </div>
                                </div>

                                <div>
                                    <Label>Status</Label>

                                    <Select
                                        value={status}
                                        onValueChange={setStatus}
                                    >
                                        <SelectTrigger className="mt-1">
                                            <SelectValue placeholder="All statuses" />
                                        </SelectTrigger>

                                        <SelectContent>
                                            <SelectItem value="all">All</SelectItem>
                                            <SelectItem value="pending">Pending</SelectItem>
                                            <SelectItem value="processing">Processing</SelectItem>
                                            <SelectItem value="sent">Sent</SelectItem>
                                            <SelectItem value="failed">Failed</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div>
                                    <Label>From Date</Label>

                                    <Input
                                        type="date"
                                        className="mt-1"
                                        value={startDate}
                                        onChange={e =>
                                            setStartDate(e.target.value)
                                        }
                                    />
                                </div>

                                <div>
                                    <Label>To Date</Label>

                                    <Input
                                        type="date"
                                        className="mt-1"
                                        value={endDate}
                                        onChange={e =>
                                            setEndDate(e.target.value)
                                        }
                                    />
                                </div>

                            </div>

                            <div className="flex justify-end">
                                <Button
                                    variant="ghost"
                                    onClick={() => {
                                        setSearch('');
                                        setStatus('all');
                                        setStartDate('');
                                        setEndDate('');
                                    }}
                                >
                                    Clear Filters
                                </Button>
                            </div>

                        </CardContent>
                    </Card>

                    {/* Email List */}

                    <Card>

                        <CardContent className="p-0">

                            <div className="overflow-x-auto">

                                <Table>

                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Job ID</TableHead>
                                            <TableHead>Recipient</TableHead>
                                            <TableHead>Subject</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead>Attempts</TableHead>
                                            <TableHead>Created At</TableHead>
                                            <TableHead>Sent At</TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>

                                    <TableBody>


                                        {loading ? (
                                            <TableRow>
                                                <TableCell colSpan={8} className="text-center py-10">
                                                    <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                                                    <p className="text-sm text-muted-foreground mt-2">
                                                        Loading emails...
                                                    </p>
                                                </TableCell>
                                            </TableRow>
                                        ) : jobs.length === 0 ? (
                                            <TableRow>
                                                <TableCell
                                                    colSpan={8}
                                                    className="text-center py-10 text-muted-foreground"
                                                >
                                                    No email records found.
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            jobs.map(job => (
                                                <TableRow key={job.id}>
                                                    <TableCell className="font-medium">
                                                        #{job.id}
                                                    </TableCell>

                                                    <TableCell className="min-w-[200px]">
                                                        {job.recipient}
                                                    </TableCell>

                                                    <TableCell className="min-w-[240px] max-w-[320px]">
                                                        <p className="truncate" title={job.subject}>
                                                            {job.subject}
                                                        </p>
                                                    </TableCell>

                                                    <TableCell>
                                                        {getStatusBadge(job.status)}
                                                    </TableCell>

                                                    <TableCell>
                                                        {job.attempts}/{job.max_attempts}
                                                    </TableCell>

                                                    <TableCell className="whitespace-nowrap">
                                                        {formatDate(job.created_at)}
                                                    </TableCell>

                                                    <TableCell className="whitespace-nowrap">
                                                        {formatDate(job.sent_at)}
                                                    </TableCell>

                                                    <TableCell>
                                                        <div className="flex items-center justify-end gap-2">
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                onClick={() => viewDetails(job)}
                                                            >
                                                                <Eye className="h-4 w-4 mr-1" />
                                                                View
                                                            </Button>

                                                            {job.status === 'failed' && (
                                                                <Button
                                                                    size="sm"
                                                                    variant="outline"
                                                                    disabled={retryingId === job.id}
                                                                    onClick={() => retryEmail(job)}
                                                                >
                                                                    {retryingId === job.id ? (
                                                                        <Loader2 className="h-4 w-4 animate-spin" />
                                                                    ) : (
                                                                        <RotateCcw className="h-4 w-4 mr-1" />
                                                                    )}
                                                                    Retry
                                                                </Button>
                                                            )}
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}


                                    </TableBody>

                                </Table>

                            </div>

                            {/* Pagination */}

                            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 border-t">

                                <p className="text-sm text-muted-foreground">
                                    Total {pagination.total} emails
                                    {' '}| Page {pagination.page} of {Math.max(1, pagination.totalPages)}
                                </p>

                                <div className="flex gap-2">

                                    <Button
                                        size="sm"
                                        variant="outline"
                                        disabled={pagination.page <= 1 || loading}
                                        onClick={() =>
                                            fetchJobs(pagination.page - 1)
                                        }
                                    >
                                        <ChevronLeft className="h-4 w-4 mr-1" />
                                        Previous
                                    </Button>

                                    <Button
                                        size="sm"
                                        variant="outline"
                                        disabled={
                                            pagination.page >= pagination.totalPages ||
                                            loading
                                        }
                                        onClick={() =>
                                            fetchJobs(pagination.page + 1)
                                        }
                                    >
                                        Next
                                        <ChevronRight className="h-4 w-4 ml-1" />
                                    </Button>

                                </div>

                            </div>

                        </CardContent>
                    </Card>

                </div>

                {/* Email Details Dialog */}

                <Dialog
                    open={!!selectedJob}
                    onOpenChange={open => {
                        if (!open) {
                            setSelectedJob(null);
                            setAttempts([]);
                        }
                    }}
                >

                    <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">

                        <DialogHeader>
                            <DialogTitle>
                                Email Details
                                {selectedJob && ` - Job #${selectedJob.id}`}
                            </DialogTitle>
                        </DialogHeader>

                        {detailLoading ? (

                            <div className="py-10 text-center">
                                <Loader2 className="h-7 w-7 animate-spin mx-auto" />
                                <p className="text-sm text-muted-foreground mt-2">
                                    Loading email details...
                                </p>
                            </div>

                        ) : selectedJob && (

                            <div className="space-y-5">

                                {/* Email Information */}

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                                    <div>
                                        <Label>Recipient</Label>
                                        <p className="text-sm mt-1 break-all">
                                            {selectedJob.recipient}
                                        </p>
                                    </div>

                                    <div>
                                        <Label>Status</Label>
                                        <div className="mt-1">
                                            {getStatusBadge(selectedJob.status)}
                                        </div>
                                    </div>

                                    <div>
                                        <Label>CC</Label>
                                        <p className="text-sm mt-1 break-all">
                                            {selectedJob.cc || '-'}
                                        </p>
                                    </div>

                                    <div>
                                        <Label>BCC</Label>
                                        <p className="text-sm mt-1 break-all">
                                            {selectedJob.bcc || '-'}
                                        </p>
                                    </div>

                                    <div className="md:col-span-2">
                                        <Label>Subject</Label>
                                        <p className="text-sm mt-1 font-medium">
                                            {selectedJob.subject}
                                        </p>
                                    </div>

                                    <div>
                                        <Label>Created At</Label>
                                        <p className="text-sm mt-1">
                                            {formatDate(selectedJob.created_at)}
                                        </p>
                                    </div>

                                    <div>
                                        <Label>Scheduled At</Label>
                                        <p className="text-sm mt-1">
                                            {formatDate(selectedJob.scheduled_at)}
                                        </p>
                                    </div>

                                    <div>
                                        <Label>Sent At</Label>
                                        <p className="text-sm mt-1">
                                            {formatDate(selectedJob.sent_at)}
                                        </p>
                                    </div>

                                    <div>
                                        <Label>Attempts</Label>
                                        <p className="text-sm mt-1">
                                            {selectedJob.attempts} / {selectedJob.max_attempts}
                                        </p>
                                    </div>

                                    <div className="md:col-span-2">
                                        <Label>Provider Message ID</Label>
                                        <p className="text-sm mt-1 break-all">
                                            {selectedJob.provider_message_id || '-'}
                                        </p>
                                    </div>

                                    {selectedJob.error_message && (
                                        <div className="md:col-span-2">
                                            <Label className="text-red-600">
                                                Latest Error
                                            </Label>

                                            <div className="mt-1 rounded-md bg-red-50 border border-red-200 p-3 text-sm text-red-700 break-words">
                                                {selectedJob.error_message}
                                            </div>
                                        </div>
                                    )}

                                </div>

                                {/* Attempt History */}

                                <div className="border-t pt-4">

                                    <h3 className="font-semibold mb-3">
                                        Attempt History
                                    </h3>

                                    {attempts.length === 0 ? (

                                        <p className="text-sm text-muted-foreground">
                                            No attempt history available.
                                        </p>

                                    ) : (

                                        <div className="overflow-x-auto">

                                            <Table>

                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead>Attempt</TableHead>
                                                        <TableHead>Status</TableHead>
                                                        <TableHead>Started At</TableHead>
                                                        <TableHead>Finished At</TableHead>
                                                    </TableRow>
                                                </TableHeader>

                                                <TableBody>

                                                    {attempts.map(attempt => (

                                                        <TableRow key={attempt.id}>

                                                            <TableCell>
                                                                #{attempt.attempt_number}
                                                            </TableCell>

                                                            <TableCell>
                                                                {getStatusBadge(attempt.status)}
                                                            </TableCell>

                                                            <TableCell className="whitespace-nowrap">
                                                                {formatDate(attempt.started_at)}
                                                            </TableCell>

                                                            <TableCell className="whitespace-nowrap">
                                                                {formatDate(attempt.finished_at)}
                                                            </TableCell>

                                                            {attempt.error_message && (
                                                                <TableCell
                                                                    colSpan={4}
                                                                    className="text-red-600 text-xs whitespace-normal break-words"
                                                                >
                                                                    Error: {attempt.error_message}
                                                                </TableCell>
                                                            )}

                                                        </TableRow>

                                                    ))}

                                                </TableBody>

                                            </Table>

                                        </div>

                                    )}

                                </div>

                                {selectedJob.status === 'failed' && (
                                    <div className="flex justify-end border-t pt-4">
                                        <Button
                                            onClick={() => retryEmail(selectedJob)}
                                            disabled={retryingId === selectedJob.id}
                                        >
                                            {retryingId === selectedJob.id ? (
                                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                            ) : (
                                                <RotateCcw className="h-4 w-4 mr-2" />
                                            )}
                                            Retry Email
                                        </Button>
                                    </div>
                                )}

                            </div>

                        )}

                    </DialogContent>

                </Dialog>

            </AdminLayout>
        </ProtectedRoute>
    );
}
