
'use client';

import { useState, useEffect, useMemo } from 'react';
import AdminLayout from '@/components/AdminLayout';
import ProtectedRoute from '@/components/ProtectedRoute';
import { toast } from 'sonner';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle
} from '@/components/ui/card';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';

import {
    Search,
    Plus,
    Edit,
    Save,
    X,
    AlertCircle,
    MapPin,
    ArrowRight,
    Filter,
    RotateCcw,
    Loader2,
    Globe,
    CheckCircle,
    ToggleLeft,
    ToggleRight
} from 'lucide-react';

// Interfaces
interface State {
    id: number;
    name: string;
}

interface City {
    id: number;
    name: string;
}

interface LocationAlias {
    id: number;
    source_city: string;
    source_state: string;
    matched_city: string;
    matched_state: string;
    isactive: number | boolean;
}

interface LocationForm {
    source_city: string;
    source_state: string;
    matched_city: string;
    matched_state: string;
}

export default function LocationMappingPage() {

    const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;

    const [mappings, setMappings] = useState<LocationAlias[]>([]);
    const [states, setStates] = useState<State[]>([]);
    const [cities, setCities] = useState<City[]>([]);

    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [isCityLoading, setIsCityLoading] = useState(false);

    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');

    const [editingId, setEditingId] = useState<number | null>(null);

    const [actionResult, setActionResult] = useState<{
        type: 'success' | 'error';
        message: string;
    } | null>(null);

    const initialForm: LocationForm = {
        source_city: '',
        source_state: '',
        matched_city: '',
        matched_state: ''
    };

    const [form, setForm] = useState<LocationForm>(initialForm);

    // Get authentication token
    const getHeaders = () => {
        const token = localStorage.getItem('adminToken');

        return {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        };
    };

    // Fetch location mappings
    const fetchMappings = async () => {
        try {
            const response = await fetch(
                `${baseUrl}/api/admin/location-aliases`,
                {
                    method: 'GET',
                    headers: getHeaders()
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || 'Failed to fetch mappings');
            }

            setMappings(result.data || []);

        } catch (error) {
            console.error(error);
            setActionResult({
                type: 'error',
                message: 'Failed to load location mappings.'
            });
        }
    };

    // Fetch states
    const fetchStates = async () => {
        try {
            const response = await fetch(
                `${baseUrl}/api/admin/country/in/states`,
                {
                    method: 'GET',
                    headers: getHeaders()
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || 'Failed to fetch states');
            }

            setStates(result.data || []);

        } catch (error) {
            console.error(error);
            setActionResult({
                type: 'error',
                message: 'Failed to load states.'
            });
        }
    };

    // Fetch cities based on selected state
    const fetchCities = async (stateId: string) => {

        if (!stateId) {
            setCities([]);
            return;
        }

        setIsCityLoading(true);

        try {
            const response = await fetch(
                `${baseUrl}/api/admin/state/${stateId}/cities`,
                {
                    method: 'GET',
                    headers: getHeaders()
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || 'Failed to fetch cities');
            }

            setCities(result.data || []);

        } catch (error) {
            console.error(error);
            setActionResult({
                type: 'error',
                message: 'Failed to load cities.'
            });
        } finally {
            setIsCityLoading(false);
        }
    };

    // Initial loading
    useEffect(() => {
        const loadInitialData = async () => {
            setIsLoading(true);

            await Promise.all([
                fetchMappings(),
                fetchStates()
            ]);

            setIsLoading(false);
        };

        loadInitialData();
    }, []);

    // Load cities when mapped state changes
    useEffect(() => {
        fetchCities(form.matched_state);
    }, [form.matched_state]);

    // Statistics
    const activeCount = mappings.filter(
        item => Boolean(Number(item.isactive))
    ).length;

    const inactiveCount = mappings.length - activeCount;

    // Filter mappings
    const filteredMappings = useMemo(() => {

        return mappings.filter(item => {

            const search = searchTerm.toLowerCase().trim();

            const matchesSearch =
                !search ||
                item.source_city?.toLowerCase().includes(search) ||
                item.source_state?.toLowerCase().includes(search) ||
                item.matched_city?.toLowerCase().includes(search) ||
                item.matched_state?.toLowerCase().includes(search);

            const isActive = Boolean(Number(item.isactive));

            const matchesStatus =
                statusFilter === 'all' ||
                (statusFilter === 'active' && isActive) ||
                (statusFilter === 'inactive' && !isActive);

            return matchesSearch && matchesStatus;
        });

    }, [mappings, searchTerm, statusFilter]);

    // Reset form
    const resetForm = () => {
        setForm(initialForm);
        setEditingId(null);
        setCities([]);
    };

    // Handle mapped state selection
    const handleStateChange = (stateId: string) => {
        setForm(prev => ({
            ...prev,
            matched_state: stateId,
            matched_city: ''
        }));

        setCities([]);
    };

    // Add or update mapping
    const handleSave = async () => {

        setActionResult(null);

        if (
            !form.source_city.trim() ||
            !form.source_state.trim() ||
            !form.matched_state ||
            !form.matched_city
        ) {
            setActionResult({
                type: 'error',
                message: 'Please fill in all required fields.'
            });
            return;
        }

        const selectedState = states.find(
            state => String(state.id) === form.matched_state
        );

        const selectedCity = cities.find(
            city => String(city.id) === form.matched_city
        );

        if (!selectedState || !selectedCity) {
            setActionResult({
                type: 'error',
                message: 'Please select a valid mapped state and city.'
            });
            return;
        }

        // Check duplicate source location
        const duplicate = mappings.find(item =>
            item.source_city.trim().toLowerCase() ===
            form.source_city.trim().toLowerCase() &&
            item.source_state.trim().toLowerCase() ===
            form.source_state.trim().toLowerCase() &&
            item.id !== editingId
        );

        if (duplicate) {
            setActionResult({
                type: 'error',
                message: 'This Google Maps city and state mapping already exists.'
            });
            return;
        }

        const payload = {
            id: editingId,
            source_city: form.source_city.trim(),
            source_state: form.source_state.trim(),
            matched_city: selectedCity.name,
            matched_state: selectedState.name
        };

        setIsSaving(true);

        try {

            const endpoint = editingId
                ? '/api/admin/location-alias/update'
                : '/api/admin/location-alias/add';

            const response = await fetch(
                `${baseUrl}${endpoint}`,
                {
                    method: 'POST',
                    headers: getHeaders(),
                    body: JSON.stringify(payload)
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || 'Unable to save mapping');
            }

            await fetchMappings();

            setActionResult({
                type: 'success',
                message: editingId
                    ? 'Location mapping updated successfully.'
                    : 'Location mapping added successfully.'
            });

            resetForm();

        } catch (error: any) {

            setActionResult({
                type: 'error',
                message: error.message || 'Failed to save location mapping.'
            });

        } finally {
            setIsSaving(false);
        }
    };

    // Edit mapping
    const handleEdit = async (item: LocationAlias) => {

        setActionResult(null);

        const matchedState = states.find(
            state =>
                state.name.toLowerCase() ===
                item.matched_state.toLowerCase()
        );

        if (!matchedState) {
            setActionResult({
                type: 'error',
                message: 'Mapped state was not found in the state master.'
            });
            return;
        }

        setEditingId(item.id);

        setForm({
            source_city: item.source_city,
            source_state: item.source_state,
            matched_city: '',
            matched_state: String(matchedState.id)
        });

        try {
            const response = await fetch(
                `${baseUrl}/api/admin/state/${matchedState.id}/cities`,
                {
                    method: 'GET',
                    headers: getHeaders()
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || 'Failed to load cities');
            }

            const cityList: City[] = result.data || [];

            setCities(cityList);

            const matchedCity = cityList.find(
                city =>
                    city.name.toLowerCase() ===
                    item.matched_city.toLowerCase()
            );

            if (matchedCity) {
                setForm(prev => ({
                    ...prev,
                    matched_city: String(matchedCity.id)
                }));
            } else {
                setActionResult({
                    type: 'error',
                    message: 'Mapped city was not found in the city master.'
                });
            }

        } catch (error) {
            console.error(error);
            setActionResult({
                type: 'error',
                message: 'Unable to load the mapped city.'
            });
        }

        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // Activate / deactivate mapping
    const handleToggleStatus = async (item: LocationAlias) => {

        const currentStatus = Boolean(Number(item.isactive));

        const confirmed = window.confirm(
            `Are you sure you want to ${currentStatus ? 'deactivate' : 'activate'} this mapping?`
        );

        if (!confirmed) return;

        setActionResult(null);
        setIsSaving(true);

        try {

            const response = await fetch(
                `${baseUrl}/api/admin/location-alias/status`,
                {
                    method: 'POST',
                    headers: getHeaders(),
                    body: JSON.stringify({
                        id: item.id,
                        isactive: currentStatus ? 0 : 1
                    })
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || 'Unable to update status');
            }

            await fetchMappings();

            setActionResult({
                type: 'success',
                message: 'Mapping status updated successfully.'
            });

        } catch (error: any) {

            setActionResult({
                type: 'error',
                message: error.message || 'Failed to update mapping status.'
            });

        } finally {
            setIsSaving(false);
        }
    };

    if (isLoading) {
        return (
            <ProtectedRoute>
                <AdminLayout>
                    <div className="flex items-center justify-center py-20">
                        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                        <span className="ml-3 text-gray-600">
                            Loading location mappings...
                        </span>
                    </div>
                </AdminLayout>
            </ProtectedRoute>
        );
    }

    return (
        <ProtectedRoute>
            <AdminLayout>

                <div className="space-y-6">

                    {/* Page Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">

                        <div>
                            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                                Location Mapping
                            </h1>

                            <p className="text-gray-500 mt-1">
                                Map Google Maps locations to freelancer service areas.
                            </p>
                        </div>

                        <Badge variant="outline" className="text-base px-3 py-2">
                            <Globe className="w-4 h-4 mr-2" />
                            {mappings.length} Mappings
                        </Badge>

                    </div>

                    {/* Result Message */}
                    {actionResult && (
                        <Alert
                            className={
                                actionResult.type === 'success'
                                    ? 'bg-green-50 border-green-200'
                                    : 'bg-red-50 border-red-200'
                            }
                        >
                            {actionResult.type === 'success'
                                ? <CheckCircle className="h-4 w-4 text-green-600" />
                                : <AlertCircle className="h-4 w-4 text-red-600" />
                            }

                            <AlertDescription>
                                {actionResult.message}
                            </AlertDescription>
                        </Alert>
                    )}

                    {/* Statistics */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

                        <Card className="bg-white shadow-sm">
                            <CardContent className="p-5">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm text-gray-500">Total Mappings</p>
                                        <h2 className="text-2xl font-bold mt-1">
                                            {mappings.length}
                                        </h2>
                                    </div>

                                    <div className="p-3 rounded-lg bg-blue-50">
                                        <MapPin className="w-6 h-6 text-blue-600" />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="bg-white shadow-sm">
                            <CardContent className="p-5">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm text-gray-500">Active</p>
                                        <h2 className="text-2xl font-bold mt-1 text-green-600">
                                            {activeCount}
                                        </h2>
                                    </div>

                                    <div className="p-3 rounded-lg bg-green-50">
                                        <CheckCircle className="w-6 h-6 text-green-600" />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="bg-white shadow-sm">
                            <CardContent className="p-5">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm text-gray-500">Inactive</p>
                                        <h2 className="text-2xl font-bold mt-1 text-gray-600">
                                            {inactiveCount}
                                        </h2>
                                    </div>

                                    <div className="p-3 rounded-lg bg-gray-100">
                                        <ToggleLeft className="w-6 h-6 text-gray-500" />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                    </div>

                    {/* Add / Edit Mapping */}
                    <Card className="bg-white/80 backdrop-blur-xl border-0 shadow-xl">

                        <CardHeader>
                            <CardTitle className="flex items-center">
                                {editingId
                                    ? <Edit className="w-5 h-5 mr-2 text-blue-600" />
                                    : <Plus className="w-5 h-5 mr-2 text-blue-600" />
                                }

                                {editingId ? 'Edit Location Mapping' : 'Add Location Mapping'}
                            </CardTitle>

                            <CardDescription>
                                Enter the location returned by Google Maps and select its corresponding freelancer service area.
                            </CardDescription>
                        </CardHeader>

                        <CardContent>

                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                                {/* Google Maps Location */}
                                <div className="space-y-4">

                                    <div className="flex items-center gap-2 text-blue-700 font-semibold">
                                        <Globe className="w-5 h-5" />
                                        Google Maps Location
                                    </div>



                                    <div className="space-y-2">
                                        <Label htmlFor="sourceState">
                                            Google Maps State *
                                        </Label>

                                        <Input
                                            id="sourceState"
                                            placeholder="e.g. Punjab or दिल्ली"
                                            value={form.source_state}
                                            onChange={(e) =>
                                                setForm(prev => ({
                                                    ...prev,
                                                    source_state: e.target.value
                                                }))
                                            }
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="sourceCity">
                                            Google Maps City / Locality *
                                        </Label>

                                        <Input
                                            id="sourceCity"
                                            placeholder="e.g. Sahibzada Ajit Singh Nagar"
                                            value={form.source_city}
                                            onChange={(e) =>
                                                setForm(prev => ({
                                                    ...prev,
                                                    source_city: e.target.value
                                                }))
                                            }
                                        />
                                    </div>

                                </div>

                                {/* Freelancer Service Area */}
                                <div className="space-y-4">

                                    <div className="flex items-center gap-2 text-green-700 font-semibold">
                                        <MapPin className="w-5 h-5" />
                                        Freelancer Service Area
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="matchedState">
                                            Mapped State *
                                        </Label>

                                        <select
                                            id="matchedState"
                                            value={form.matched_state}
                                            onChange={(e) => handleStateChange(e.target.value)}
                                            className="w-full h-10 px-3 border border-gray-300 rounded-md bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        >
                                            <option value="">Select State</option>

                                            {states.map(state => (
                                                <option key={state.id} value={state.id}>
                                                    {state.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="matchedCity">
                                            Mapped City *
                                        </Label>

                                        <select
                                            id="matchedCity"
                                            value={form.matched_city}
                                            onChange={(e) =>
                                                setForm(prev => ({
                                                    ...prev,
                                                    matched_city: e.target.value
                                                }))
                                            }
                                            disabled={!form.matched_state || isCityLoading}
                                            className="w-full h-10 px-3 border border-gray-300 rounded-md bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                                        >
                                            <option value="">
                                                {isCityLoading ? 'Loading cities...' : 'Select City'}
                                            </option>

                                            {cities.map(city => (
                                                <option key={city.id} value={city.id}>
                                                    {city.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                </div>

                            </div>

                            {/* Mapping Preview */}
                            {(form.source_city || form.matched_city) && (
                                <div className="mt-6 p-4 rounded-lg bg-blue-50 border border-blue-100">

                                    <p className="text-sm font-medium text-gray-600 mb-2">
                                        Mapping Preview
                                    </p>

                                    <div className="flex flex-col sm:flex-row items-center gap-3">

                                        <div className="flex-1 w-full bg-white rounded-lg border p-3">
                                            <p className="text-xs text-gray-500">
                                                Google Maps
                                            </p>

                                            <p className="font-semibold text-gray-900">
                                                {form.source_city || 'Source city'}
                                            </p>

                                            <p className="text-sm text-gray-500">
                                                {form.source_state || 'Source state'}
                                            </p>
                                        </div>

                                        <ArrowRight className="w-5 h-5 text-blue-600 rotate-90 sm:rotate-0" />

                                        <div className="flex-1 w-full bg-white rounded-lg border p-3">
                                            <p className="text-xs text-gray-500">
                                                Freelancer Service Area
                                            </p>

                                            <p className="font-semibold text-gray-900">
                                                {cities.find(
                                                    city => String(city.id) === form.matched_city
                                                )?.name || 'Mapped city'}
                                            </p>

                                            <p className="text-sm text-gray-500">
                                                {states.find(
                                                    state => String(state.id) === form.matched_state
                                                )?.name || 'Mapped state'}
                                            </p>
                                        </div>

                                    </div>
                                </div>
                            )}

                            {/* Buttons */}
                            <div className="flex justify-end gap-3 mt-6 pt-4 border-t">

                                {editingId && (
                                    <Button
                                        variant="outline"
                                        onClick={resetForm}
                                        disabled={isSaving}
                                    >
                                        <X className="w-4 h-4 mr-2" />
                                        Cancel Edit
                                    </Button>
                                )}

                                <Button
                                    onClick={handleSave}
                                    disabled={isSaving || isCityLoading}
                                    className="bg-blue-600 hover:bg-blue-700 text-white"
                                >
                                    {isSaving
                                        ? <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                        : editingId
                                            ? <Save className="w-4 h-4 mr-2" />
                                            : <Plus className="w-4 h-4 mr-2" />
                                    }

                                    {editingId ? 'Update Mapping' : 'Save Mapping'}
                                </Button>

                            </div>

                        </CardContent>
                    </Card>

                    {/* Existing Mappings */}
                    <Card className="bg-white/80 backdrop-blur-xl border-0 shadow-xl">

                        <CardHeader>
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">

                                <div>
                                    <CardTitle>Existing Mappings</CardTitle>
                                    <CardDescription>
                                        View and manage Google Maps location aliases.
                                    </CardDescription>
                                </div>

                                <Badge variant="outline" className="text-base px-3 py-1">
                                    {filteredMappings.length} Records
                                </Badge>

                            </div>
                        </CardHeader>

                        <CardContent>

                            {/* Filters */}
                            <div className="flex flex-col sm:flex-row gap-3 mb-5">

                                <div className="relative flex-1">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />

                                    <Input
                                        placeholder="Search source city, mapped city or state..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="pl-10"
                                    />
                                </div>

                                <select
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                    className="h-10 px-3 border border-gray-300 rounded-md bg-white text-sm"
                                >
                                    <option value="all">All Statuses</option>
                                    <option value="active">Active</option>
                                    <option value="inactive">Inactive</option>
                                </select>

                                <Button
                                    variant="outline"
                                    onClick={() => {
                                        setSearchTerm('');
                                        setStatusFilter('all');
                                    }}
                                >
                                    <RotateCcw className="w-4 h-4 mr-2" />
                                    Reset
                                </Button>

                            </div>

                            {/* Table */}
                            <div className="overflow-x-auto">

                                <table className="w-full min-w-[850px]">

                                    <thead>
                                        <tr className="border-b border-gray-200 bg-gray-50">
                                            <th className="text-left py-3 px-3 text-sm font-semibold text-gray-700">
                                                ID
                                            </th>

                                            <th className="text-left py-3 px-3 text-sm font-semibold text-gray-700">
                                                Google Maps Location
                                            </th>

                                            <th className="text-center py-3 px-3">
                                                <ArrowRight className="w-4 h-4 mx-auto text-gray-400" />
                                            </th>

                                            <th className="text-left py-3 px-3 text-sm font-semibold text-gray-700">
                                                Freelancer Service Area
                                            </th>

                                            <th className="text-left py-3 px-3 text-sm font-semibold text-gray-700">
                                                Status
                                            </th>

                                            <th className="text-left py-3 px-3 text-sm font-semibold text-gray-700">
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>

                                    <tbody>

                                        {filteredMappings.map(item => {

                                            const isActive = Boolean(Number(item.isactive));

                                            return (
                                                <tr
                                                    key={item.id}
                                                    className="border-b border-gray-100 hover:bg-gray-50"
                                                >

                                                    <td className="py-4 px-3 text-sm text-gray-500">
                                                        {item.id}
                                                    </td>

                                                    <td className="py-4 px-3">
                                                        <div className="font-medium text-gray-900">
                                                            {item.source_city}
                                                        </div>

                                                        <div className="text-sm text-gray-500">
                                                            {item.source_state}
                                                        </div>
                                                    </td>

                                                    <td className="py-4 px-3 text-center">
                                                        <ArrowRight className="w-4 h-4 mx-auto text-blue-500" />
                                                    </td>

                                                    <td className="py-4 px-3">
                                                        <div className="font-medium text-gray-900">
                                                            {item.matched_city}
                                                        </div>

                                                        <div className="text-sm text-gray-500">
                                                            {item.matched_state}
                                                        </div>
                                                    </td>

                                                    <td className="py-4 px-3">
                                                        {isActive ? (
                                                            <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
                                                                Active
                                                            </Badge>
                                                        ) : (
                                                            <Badge variant="secondary">
                                                                Inactive
                                                            </Badge>
                                                        )}
                                                    </td>

                                                    <td className="py-4 px-3">
                                                        <div className="flex items-center gap-2">

                                                            <Button
                                                                variant="outline"
                                                                size="sm"
                                                                onClick={() => handleEdit(item)}
                                                                disabled={isSaving}
                                                                title="Edit mapping"
                                                            >
                                                                <Edit className="w-3.5 h-3.5" />
                                                            </Button>

                                                            <Button
                                                                variant="outline"
                                                                size="sm"
                                                                onClick={() => handleToggleStatus(item)}
                                                                disabled={isSaving}
                                                                title={isActive ? 'Deactivate' : 'Activate'}
                                                            >
                                                                {isActive ? (
                                                                    <ToggleRight className="w-4 h-4 text-green-600" />
                                                                ) : (
                                                                    <ToggleLeft className="w-4 h-4 text-gray-500" />
                                                                )}
                                                            </Button>

                                                        </div>
                                                    </td>

                                                </tr>
                                            );
                                        })}

                                    </tbody>
                                </table>

                            </div>

                            {filteredMappings.length === 0 && (
                                <div className="text-center py-12">
                                    <MapPin className="w-12 h-12 text-gray-300 mx-auto mb-3" />

                                    <h3 className="text-lg font-medium text-gray-900">
                                        No location mappings found
                                    </h3>

                                    <p className="text-gray-500 text-sm mt-1">
                                        Add a new mapping or adjust your search filters.
                                    </p>
                                </div>
                            )}

                        </CardContent>
                    </Card>

                </div>

            </AdminLayout>
        </ProtectedRoute>
    );
}
