'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
    Globe,
    Sparkles,
    IndianRupee,
    ZoomIn,
    X,
    CreditCard,
    FileText,
    MapPin,
    Clock,
    Star,
    Briefcase,
    CheckCircle,
    XCircle,
    Loader2,
    AlertCircle,
    User,
    FileCheck,
    UserCheck
} from 'lucide-react';

interface Service {
    name: string;
    price: number;        // Amount freelancer receives
    commission: number;   // Platform commission
    servicefee: number;  // Customer pays
    location: string;
    duration: string;
}

interface ProfileData {
    id: string;
    consultantid: string;
    name: string;
    email: string;
    phone: string;
    address?: string;
    city?: string;
    state?: string;
    zipcode?: string;
    profileImage: string;
    identificationNumber: string;
    pan: string;
    idType: string;
    idDocument: string;
    idDocumentFrontImage: string;
    idDocumentBackImage: string;
    languages: string[];
    rituals: string[];
    status: 'active' | 'inactive';
    profile: 'approved' | 'pending' | 'rejected' | 'not submitted';
    profileapproved: 'pending' | 'approved' | 'rejected';
    docapproved: 'pending' | 'approved' | 'rejected';
    // Optional fields for different profile types
    about?: string;
    bio?: string;
    experience?: string;
    rejectreason?: string;
    rating?: number;
    completedProjects?: number;
    servicecommission?: number | null;
    skills?: string[];
    services?: Service[];
    joinedDate?: string;
    lastActive?: string;
    submittedDate?: string;
}

interface OnBoardingModalProps {
    profile: ProfileData | null;
    isOpen: boolean;
    onClose: () => void;
    onStatusChange?: (consultantId: string, profileId: string, action: 'approve' | 'reject', rejectreason: string) => void;
    actionLoading?: string | null;
    title?: string;
    description?: string;
    showActions?: boolean;
    profileType?: 'consultant' | 'freelancer';
    onActionComplete?: () => void; // New prop for refresh callback
}

export default function OnboardingModal({
    profile,
    isOpen,
    onClose,
    onStatusChange,
    actionLoading,
    title = "Profile Details",
    description = "Detailed information about the profile",
    showActions = false,
    profileType = 'consultant',
    onActionComplete
}: OnBoardingModalProps) {
    const [bannerUploading, setBannerUploading] = useState(false);
    const [bannerPreview, setBannerPreview] = useState('');
    const [imageZoom, setImageZoom] = useState<string | null>(null);
    const [newRejectReason, setNewRejectReason] = useState('');
    if (!profile) return null;

    const handleStatusChange = async (consultantId: string, profileId: string, action: 'approve' | 'reject') => {
        if (onStatusChange) {

            if (action === 'reject' && newRejectReason.trim() === '') {
                alert("Rejection reason is required."); // You can replace with toast or error UI
                return;
            }
            try {
                await onStatusChange(consultantId, profileId, action, newRejectReason.trim());
                // Call the refresh callback after the action is complete
                if (onActionComplete) {
                    onActionComplete();
                }
            } catch (error) {
                console.error('Error in status change:', error);
            }
        }
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'active':
                return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Active</Badge>;
            case 'inactive':
                return <Badge variant="secondary">Inactive</Badge>;
            default:
                return <Badge variant="outline">Unknown</Badge>;
        }
    };
    const uploadBannerImage = async (file: File) => {
        const allowedTypes = [
            'image/jpeg',
            'image/png',
            'image/webp'
        ];

        if (!allowedTypes.includes(file.type)) {
            setMessage('Only JPG, PNG and WEBP images are allowed.');
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setMessage('Image size must not exceed 5 MB.');
            return;
        }

        // Show preview immediately, before upload completes.
        const localPreview = URL.createObjectURL(file);

        setBannerPreview(localPreview);

        // Do not save the old image URL if a new upload fails.
        updateForm('bannerimg', '');

        try {
            setBannerUploading(true);
            setMessage('');

            const formData = new FormData();
            formData.append('banner', file);

            const token = localStorage.getItem('adminToken');

            const response = await fetch(
                `${API_BASE}/api/admin/advertisements/upload-banner`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${token}`
                    },
                    body: formData
                }
            );

            const result = await getJson(response);

            const imageUrl = result.data?.url;

            if (!imageUrl) {
                throw new Error('Image uploaded but image URL was not returned.');
            }

            updateForm('bannerimg', imageUrl);
            setBannerPreview(imageUrl);

            URL.revokeObjectURL(localPreview);

            setMessage('Banner image uploaded successfully.');

        } catch (error: any) {
            setMessage(error.message || 'Banner upload failed.');
        } finally {
            setBannerUploading(false);
        }
    };
    const getProfileBadge = (profileStatus: string) => {
        switch (profileStatus) {
            case 'approved':
                return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
                    <UserCheck className="w-3 h-3 mr-1" />  <CheckCircle className="w-3 h-3 mr-1" />
                    Approved
                </Badge>;
            case 'rejected':
                return <Badge variant="destructive">
                    <UserCheck className="w-3 h-3 mr-1" /> <XCircle className="w-3 h-3 mr-1" />
                    Rejected
                </Badge>;
            case 'pending':
                return <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">
                    <UserCheck className="w-3 h-3 mr-1" />   <Clock className="w-3 h-3 mr-1" />
                    Pending
                </Badge>;
            default:
                return <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">
                    <UserCheck className="w-3 h-3 mr-1" />  <Clock className="w-3 h-3 mr-1" />
                    Not Submitted
                </Badge>;
        }
    };
    const getDocBadge = (profileStatus: string) => {
        switch (profileStatus) {
            case 'approved':
                return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
                    <FileCheck className="w-3 h-3 mr-1" />  <CheckCircle className="w-3 h-3 mr-1" />
                    Approved
                </Badge>;
            case 'rejected':
                return <Badge variant="destructive">
                    <FileCheck className="w-3 h-3 mr-1" /> <XCircle className="w-3 h-3 mr-1" />
                    Rejected
                </Badge>;
            case 'pending':
                return <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">
                    <FileCheck className="w-3 h-3 mr-1" />   <Clock className="w-3 h-3 mr-1" />
                    Pending
                </Badge>;
            default:
                return <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">
                    <FileCheck className="w-3 h-3 mr-1" />  <Clock className="w-3 h-3 mr-1" />
                    Not Submitted
                </Badge>;
        }
    };
    // Group services by name for better display
    const groupServicesByName = (services: Service[]) => {
        const grouped: { [key: string]: Service[] } = {};
        services.forEach(service => {
            if (!grouped[service.name]) {
                grouped[service.name] = [];
            }
            grouped[service.name].push(service);
        });
        return grouped;
    };

    return (
        <>
            <Dialog open={isOpen} onOpenChange={onClose}>
                <DialogContent className="sm:max-w-4xl">
                    <DialogHeader>
                        <DialogTitle>{title}</DialogTitle>
                        <DialogDescription>{description}</DialogDescription>
                    </DialogHeader>

                    <div className="space-y-6 max-h-[80vh] overflow-y-auto">
                        {/* Profile Header */}
                        <div className="flex items-start space-x-6">
                            <div className="relative">
                                <img
                                    src={profile.profileImage}
                                    alt={profile.name}
                                    className="w-32 h-32 rounded-2xl object-cover border-4 border-gray-200 shadow-lg cursor-pointer hover:shadow-xl transition-shadow duration-200"
                                    onClick={() => setImageZoom(profile.profileImage)}
                                />
                                <div className="absolute inset-0 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity duration-200 bg-black/20 rounded-2xl cursor-pointer"
                                    onClick={() => setImageZoom(profile.profileImage)}>
                                    <ZoomIn className="h-8 w-8 text-white" />
                                </div>
                            </div>
                            <div className="flex-1">
                                <div className="flex items-center space-x-2 mb-2">
                                    <h3 className="text-2xl font-bold text-gray-900">{profile.name}</h3>
                                    {getProfileBadge(profile.profileapproved)}
                                    {getDocBadge(profile.docapproved)}

                                </div>
                                <p className="text-gray-600 mb-1">{profile.email}</p>
                                <p className="text-gray-600 mb-1">{profile.phone}</p>
                                {profile.experience && (
                                    <p className="text-sm text-gray-500 mb-3">
                                        Experience: {profile.experience} years
                                    </p>
                                )}
                                <div className="flex items-center space-x-2">
                                    {/* <Badge variant="outline" className="bg-blue-50 text-blue-700">
                                        <User className="w-3 h-3 mr-1" />
                                        {profileType === 'consultant' ? 'Spiritual Consultant' : 'Freelancer'}
                                    </Badge> */}
                                    {getStatusBadge(profile.status)}
                                </div>
                            </div>
                        </div>
                        {/* Service Commission */}
                        {profile.servicecommission !== undefined && (
                            <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h4 className="font-semibold text-gray-900">
                                            Service Commission
                                        </h4>
                                        <p className="text-sm text-gray-500 mt-1">
                                            Consultant commission rate
                                        </p>
                                    </div>

                                    <div className="text-right">
                                        <span className="text-3xl font-bold text-indigo-700">
                                            {profile.servicecommission}%
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}
                        {/* Address Section */}
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                            <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                                <MapPin className="w-4 h-4 mr-2 text-blue-600" />
                                Address Details
                            </h4>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <p className="text-xs text-gray-500 mb-1">
                                        Address
                                    </p>
                                    <p className="text-sm font-medium text-gray-900">
                                        {profile.address || 'Not provided'}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-xs text-gray-500 mb-1">
                                        City
                                    </p>
                                    <p className="text-sm font-medium text-gray-900">
                                        {profile.city || 'Not provided'}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-xs text-gray-500 mb-1">
                                        State
                                    </p>
                                    <p className="text-sm font-medium text-gray-900">
                                        {profile.state || 'Not provided'}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-xs text-gray-500 mb-1">
                                        PIN Code
                                    </p>
                                    <p className="text-sm font-medium text-gray-900">
                                        {profile.zipcode || 'Not provided'}
                                    </p>
                                </div>
                            </div>
                        </div>
                        {/* About/Bio Section */}
                        {(profile.about || profile.bio) && (
                            <div>
                                <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                                    <FileText className="w-4 h-4 mr-2 text-blue-600" />
                                    About
                                </h4>
                                <p className="text-gray-700 text-sm leading-relaxed bg-gray-50 p-4 rounded-lg">
                                    {profile.about || profile.bio}
                                </p>
                            </div>
                        )}

                        {/* Languages and Rituals */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="bg-blue-50 p-4 rounded-lg">
                                <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                                    <Globe className="w-4 h-4 mr-2 text-blue-600" />
                                    Languages
                                </h4>
                                <div className="flex flex-wrap gap-2">
                                    {profile.languages.map((language) => (
                                        <Badge key={language} className="bg-blue-100 text-blue-800 hover:bg-blue-100">
                                            {language}
                                        </Badge>
                                    ))}
                                </div>
                            </div>

                            <div className="bg-purple-50 p-4 rounded-lg">
                                <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                                    <Sparkles className="w-4 h-4 mr-2 text-purple-600" />
                                    Ritual Styles
                                </h4>
                                <div className="space-y-2">
                                    {profile.rituals.map((ritual) => (
                                        <Badge key={ritual} variant="outline" className="bg-purple-50 text-purple-700 border-purple-200 block w-full text-center">
                                            {ritual}
                                        </Badge>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Skills Section (for freelancers) */}
                        {profile.skills && profile.skills.length > 0 && (
                            <div>
                                <h4 className="font-semibold text-gray-900 mb-3">Skills & Expertise</h4>
                                <div className="flex flex-wrap gap-2">
                                    {profile.skills.map((skill) => (
                                        <Badge key={skill} variant="outline" className="bg-green-50 text-green-700 border-green-200">
                                            {skill}
                                        </Badge>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Services Section */}


                        {profile.services && profile.services.length > 0 && (
                            <div className="bg-green-50 p-3 rounded-lg">
                                <h4 className="font-medium text-gray-900 mb-3 flex items-center text-sm">
                                    <IndianRupee className="w-4 h-4 mr-2 text-green-600" />
                                    Services & Location-Based Pricing
                                </h4>

                                <div className="space-y-2">
                                    {Object.entries(
                                        profile.services.reduce<Record<string, typeof profile.services>>(
                                            (groups, service) => {
                                                const location = service.location || 'Other';

                                                if (!groups[location]) {
                                                    groups[location] = [];
                                                }

                                                groups[location].push(service);

                                                return groups;
                                            },
                                            {}
                                        ) as Record<string, typeof profile.services>
                                    ).map(([location, services]) => (
                                        <div
                                            key={location}
                                            className="bg-white rounded-lg border border-green-200 overflow-hidden"
                                        >
                                            {/* Location heading */}
                                            <div className="px-3 py-2 bg-green-50 border-b flex items-center justify-between">
                                                <div className="flex items-center font-semibold text-gray-800 text-sm">
                                                    <MapPin className="w-4 h-4 mr-2 text-green-600" />
                                                    {location}
                                                </div>

                                                <span className="text-xs text-gray-500">
                                                    {services.length} {services.length === 1 ? 'Service' : 'Services'}
                                                </span>
                                            </div>

                                            {/* Pricing table */}
                                            <div className="overflow-x-auto">
                                                <table className="w-full text-xs text-left">
                                                    <thead className="bg-gray-50 text-gray-500">
                                                        <tr>
                                                            <th className="px-3 py-2 font-medium">Service</th>
                                                            <th className="px-3 py-2 font-medium text-right">
                                                                Freelancer Gets
                                                            </th>
                                                            <th className="px-3 py-2 font-medium text-right">
                                                                Customer Pays
                                                            </th>
                                                        </tr>
                                                    </thead>

                                                    <tbody className="divide-y divide-gray-100">
                                                        {services.map((service, index) => (
                                                            <tr key={index}>
                                                                <td className="px-3 py-2 font-medium text-gray-800">
                                                                    {service.name || ''}
                                                                </td>

                                                                <td className="px-3 py-2 text-right font-semibold text-green-700 whitespace-nowrap">
                                                                    ₹{Number(service.price || 0).toLocaleString('en-IN')}
                                                                </td>

                                                                <td className="px-3 py-2 text-right font-semibold text-gray-900 whitespace-nowrap">
                                                                    ₹{Number(service.servicefee || 0).toLocaleString('en-IN')}
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}


                        {/* ID Documents Section */}
                        <div className="bg-gray-50 p-4 rounded-lg">
                            <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                                <CreditCard className="w-4 h-4 mr-2 text-gray-600" />
                                Identification Documents
                            </h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="bg-white p-4 rounded border">
                                    <div className="mb-3">
                                        <span className="text-sm text-gray-500">Document Type:</span>
                                        <p className="font-medium">{profile.idType}</p>
                                    </div>
                                    <div className="mb-3">
                                        <span className="text-sm text-gray-500">ID Number:</span>
                                        <p className="font-mono font-medium">{profile.identificationNumber}</p>
                                    </div>
                                    <div className="mb-3">
                                        <span className="text-sm text-gray-500">PAN:</span>
                                        <p className="font-mono font-medium">{profile.pan}</p>
                                    </div>
                                </div>

                                <div className="bg-white p-4 rounded border">
                                    <div className="mb-3">
                                        <span className="text-sm text-gray-500 block mb-2">Document Images:</span>
                                        <div className="grid grid-cols-2 gap-4">

                                            {/* Front Side */}
                                            <div className="relative group">
                                                <img
                                                    src={profile.idDocumentFrontImage}
                                                    alt={`${profile.idType} Document Front`}
                                                    className="w-full h-32 object-cover rounded border cursor-pointer hover:shadow-lg transition-shadow duration-200"
                                                    onClick={() => setImageZoom(profile.idDocumentFrontImage)}
                                                />
                                                <div
                                                    className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-black/20 rounded cursor-pointer"
                                                    onClick={() => setImageZoom(profile.idDocumentFrontImage)}
                                                >
                                                    <ZoomIn className="h-6 w-6 text-white" />
                                                </div>
                                                <p className="text-xs text-gray-500 mt-1 text-center">Front Side</p>
                                            </div>

                                            {/* Back Side */}
                                            <div className="relative group">
                                                <img
                                                    src={profile.idDocumentBackImage}
                                                    alt={`${profile.idType} Document Back`}
                                                    className="w-full h-32 object-cover rounded border cursor-pointer hover:shadow-lg transition-shadow duration-200"
                                                    onClick={() => setImageZoom(profile.idDocumentBackImage)}
                                                />
                                                <div
                                                    className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-black/20 rounded cursor-pointer"
                                                    onClick={() => setImageZoom(profile.idDocumentBackImage)}
                                                >
                                                    <ZoomIn className="h-6 w-6 text-white" />
                                                </div>
                                                <p className="text-xs text-gray-500 mt-1 text-center">Back Side</p>
                                            </div>

                                        </div>
                                        <p className="text-xs text-gray-500 mt-2">Click to view full size</p>
                                    </div>
                                </div>

                            </div>
                        </div>

                        {/* Performance/Activity Section */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* Performance (for freelancers) */}
                            {(profile.rating !== undefined || profile.completedProjects !== undefined) && (
                                <div className="bg-blue-50 p-4 rounded-lg">
                                    <h4 className="font-medium text-gray-900 mb-2">Performance</h4>
                                    <div className="space-y-2 text-sm">
                                        {profile.rating !== undefined && (
                                            <div className="flex justify-between">
                                                <span className="text-gray-500">Rating:</span>
                                                <div className="flex items-center">
                                                    <Star className="w-4 h-4 text-yellow-500 mr-1" />
                                                    <span className="font-medium">{profile.rating}</span>
                                                </div>
                                            </div>
                                        )}
                                        {profile.completedProjects !== undefined && (
                                            <div className="flex justify-between">
                                                <span className="text-gray-500">Orders:</span>
                                                <span className="font-medium">{profile.completedProjects}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Activity */}
                            <div className="bg-green-50 p-4 rounded-lg">
                                <h4 className="font-medium text-gray-900 mb-2">Activity</h4>
                                <div className="space-y-2 text-sm">
                                    {(profile.joinedDate || profile.submittedDate) && (
                                        <div className="flex justify-between">
                                            <span className="text-gray-500">{profile.joinedDate ? 'Joined:' : 'Submitted:'}</span>
                                            <span>{new Date(profile.joinedDate || profile.submittedDate!).toLocaleDateString()}</span>
                                        </div>
                                    )}
                                    {profile.lastActive && (
                                        <div className="flex justify-between">
                                            <span className="text-gray-500">Last Active:</span>
                                            <span>{new Date(profile.lastActive).toLocaleDateString()}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Last Reject Reason */}
                        {/* {profile.profile !== 'approved' && (
                            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                                <div className="flex flex-col space-y-4">


                                    <div>
                                        <h4 className="font-medium text-gray-900 mb-1">Last Reject Reason</h4>
                                        <p className="text-sm text-gray-700">{profile.rejectreason}</p>
                                    </div>
                                    {profile.profile == 'pending' && (

                                        < div >
                                            <label className="block text-sm font-medium text-gray-800 mb-1">
                                                Enter new reason
                                            </label>
                                            <textarea
                                                className="w-[600px] max-w-full p-2 border border-gray-300 rounded text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-500"
                                                rows={3}
                                                value={newRejectReason || ""}
                                                onChange={(e) => setNewRejectReason(e.target.value)}
                                                placeholder="Enter reason for rejection"
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>
                        )} */}



                        {/* Profile Status Warning */}
                        {profile.profile !== 'approved' && (
                            <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                                <div className="flex items-start space-x-2">
                                    <AlertCircle className="h-5 w-5 text-orange-600 mt-0.5" />
                                    <div>
                                        <h4 className="font-medium text-orange-900 mb-1">
                                            Freelancer {profile.profile === 'rejected' ? 'Rejected' : 'Onboarding Pending'}
                                        </h4>
                                        <p className="text-sm text-orange-700">
                                            {profile.profile === 'rejected'
                                                ? `This ${profileType}'s profile has been rejected and requires review.`
                                                : `This Freelancer's profile has registered on the platform but has not yet completed the onboarding process.`
                                            }
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}
                        {/* Action Buttons */}
                        {showActions && (profile.status === 'inactive') && onStatusChange && (
                            <div className="flex justify-end space-x-3 pt-4 border-t">
                                {/* <Button
                                    variant="outline"
                                    onClick={() => handleStatusChange(profile.consultantid, profile.id, 'reject')}
                                    disabled={!!actionLoading}
                                    className="hover:bg-red-50 hover:border-red-200"
                                >
                                    {actionLoading === profile.id ? (
                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    ) : (
                                        <XCircle className="w-4 h-4 mr-2" />
                                    )}
                                    Reject
                                </Button> */}
                                <Button
                                    onClick={() => handleStatusChange(profile.consultantid, profile.id, 'approve')}
                                    disabled={!!actionLoading}
                                    className="bg-green-600 hover:bg-green-700 text-white"
                                >
                                    {actionLoading === profile.id ? (
                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    ) : (
                                        <CheckCircle className="w-4 h-4 mr-2" />
                                    )}
                                    Onboard
                                </Button>
                            </div>
                        )}
                    </div>
                </DialogContent>
            </Dialog >

            {/* Image Zoom Modal */}
            < Dialog open={!!imageZoom
            } onOpenChange={() => setImageZoom(null)}>
                <DialogContent className="sm:max-w-2xl p-0 bg-transparent border-0 shadow-none">
                    <div className="relative">
                        <Button
                            variant="ghost"
                            size="sm"
                            className="absolute top-2 right-2 z-10 bg-black/50 hover:bg-black/70 text-white rounded-full w-8 h-8 p-0"
                            onClick={() => setImageZoom(null)}
                        >
                            <X className="h-4 w-4" />
                        </Button>
                        {imageZoom && (
                            <img
                                src={imageZoom}
                                alt="Zoomed Image"
                                className="w-full h-auto max-h-[80vh] object-contain rounded-lg shadow-2xl"
                            />
                        )}
                    </div>
                </DialogContent>
            </Dialog >
        </>
    );
}