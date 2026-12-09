import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Users, UserPlus, Shield, Loader2, Mail, ShieldAlert, Search, Pencil, Trash2, AlertTriangle } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import TeamInvitations from "@/components/common/TeamInvitations";

const TeamManagementPage = () => {
  const [team, setTeam] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  
  // Form state
  const [selectedUser, setSelectedUser] = useState(null);
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState('USER');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const USER_LIMIT = 5;

  const fetchTeam = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/team`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTeam(res.data);
    } catch (err) {
      console.error("Failed to load team:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTeam();
  }, []);

  // --- HANDLERS ---
  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!newEmail || !newPassword) return;
    
    setIsSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      await axios.post(`${import.meta.env.VITE_API_URL}/api/team`, 
        { email: newEmail, password: newPassword, role: newRole },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setNewEmail('');
      setNewPassword('');
      setNewRole('USER');
      setIsAddModalOpen(false);
      fetchTeam();
      alert("Team member added successfully!");

    } catch (err) {
      if (err.response?.status === 403 || err.response?.status === 400) {
        alert(err.response.data.message);
      } else {
        alert("Failed to add team member.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditModal = (user) => {
    setSelectedUser(user);
    setNewEmail(user.email);
    setNewRole(user.role);
    setNewPassword(''); // Optional for edit
    setIsEditModalOpen(true);
  };

  const handleEditMember = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      // Note: You will need a PUT /api/team/:id route on your backend for this to work!
      await axios.put(`${import.meta.env.VITE_API_URL}/api/team/${selectedUser.id}`, 
        { email: newEmail, role: newRole, password: newPassword ? newPassword : undefined },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setIsEditModalOpen(false);
      fetchTeam();
      alert("Team member updated!");
    } catch (err) {
      console.error(err);
      alert("Failed to update user. Make sure you added the PUT route to your backend!");
    } finally {
      setIsSubmitting(false);
    }
  };

  const openDeleteModal = (user) => {
    setSelectedUser(user);
    setIsDeleteModalOpen(true);
  };

  const handleDeleteMember = async () => {
    setIsSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      // Note: You will need a DELETE /api/team/:id route on your backend for this to work!
      await axios.delete(`${import.meta.env.VITE_API_URL}/api/team/${selectedUser.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setIsDeleteModalOpen(false);
      fetchTeam();
    } catch (err) {
      console.error(err);
      alert("Failed to delete user. Make sure you added the DELETE route to your backend!");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filter team based on search query
  const filteredTeam = team.filter(member => 
    member.email.toLowerCase().includes(searchQuery.toLowerCase()) || 
    member.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500 text-left pb-12 max-w-[1400px] mx-auto">
      
      {/* PAGE HEADER */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-2">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Team Management
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-2 text-sm">
            Manage, invite, and track access for all users in your workspace.
          </p>
        </div>
        
        {/* Top Right Actions */}
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 shadow-sm">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Quota</span>
            <span className={cn("text-sm font-bold", team.length >= USER_LIMIT ? "text-red-500" : "text-slate-700 dark:text-slate-200")}>
                {team.length} / {USER_LIMIT}
            </span>
          </div>

          <Button 
            onClick={() => {
              setNewEmail(''); setNewPassword(''); setNewRole('USER'); setIsAddModalOpen(true);
            }}
            disabled={team.length >= USER_LIMIT}
            className={cn(
              "font-semibold rounded-xl px-5 h-11 shadow-md transition-all", 
              team.length >= USER_LIMIT 
                ? "bg-slate-200 text-slate-400 dark:bg-slate-800" 
                : "bg-blue-600 hover:bg-blue-700 text-white"
            )}
          >
            <UserPlus className="h-4 w-4 mr-2" /> 
            Add New User
          </Button>
        </div>
      </div>

      {/* LIMIT WARNING BANNER */}
      {team.length >= USER_LIMIT && (
          <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 p-4 rounded-xl flex items-center gap-3 text-amber-700 dark:text-amber-400 shadow-sm">
              <ShieldAlert className="h-5 w-5 shrink-0" />
              <p className="text-sm font-medium">You have reached your limit of {USER_LIMIT} team members. To add more users, please contact support to upgrade your plan.</p>
          </div>
      )}

      {/* MAIN DATA CARD */}
      {localStorage.getItem('userRole') === 'COMPANY_ADMIN' && <TeamInvitations />}

      <Card className="border-slate-200 dark:border-slate-800 shadow-sm bg-white dark:bg-[#0B1120] overflow-hidden rounded-2xl">
        
        {/* INNER CARD HEADER WITH SEARCH */}
        <div className="flex flex-col sm:flex-row justify-between items-center p-5 border-b border-slate-100 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-900/30">
          <div className="flex items-center gap-3 w-full sm:w-auto mb-4 sm:mb-0">
            <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 tracking-tight">All Users</h2>
            <span className="bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400 py-0.5 px-2.5 rounded-full text-xs font-bold border border-blue-200 dark:border-blue-800/50">
              {team.length}
            </span>
          </div>

          <div className="relative w-full sm:w-[350px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input 
              placeholder="Search by email or role..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 dark:text-slate-200 focus-visible:ring-blue-500 rounded-xl h-10 transition-colors" 
            />
          </div>
        </div>

        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-20 flex flex-col items-center justify-center gap-4">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600 dark:text-blue-500" />
              <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Loading workspace users...</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50/80 dark:bg-slate-900/50 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest border-b border-slate-200 dark:border-slate-800/80">
                  <tr>
                    <th className="p-5 pl-8 font-semibold">Email Address</th>
                    <th className="p-5 font-semibold">Account Role</th>
                    <th className="p-5 font-semibold">Date Added</th>
                    <th className="p-5 font-semibold text-right pr-8">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {filteredTeam.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="p-12 text-center text-slate-500 dark:text-slate-400 text-sm">
                        No users found matching "{searchQuery}"
                      </td>
                    </tr>
                  ) : (
                    filteredTeam.map((member) => (
                      <tr key={member.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors group">
                        <td className="p-5 pl-8 font-medium text-slate-900 dark:text-slate-100 flex items-center gap-4">
                          <div className="h-10 w-10 rounded-full bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 shadow-sm">
                              {member.role === 'COMPANY_ADMIN' ? <Shield className="h-4 w-4 text-blue-600 dark:text-blue-400" /> : <Mail className="h-4 w-4 text-slate-400 dark:text-slate-500" />}
                          </div>
                          <span className="truncate">{member.email}</span>
                        </td>
                        <td className="p-5">
                          <span className={cn(
                            "px-3 py-1 text-[11px] font-bold uppercase tracking-wider rounded-lg border flex items-center w-max gap-1.5", 
                              member.role === 'COMPANY_ADMIN' 
                              ? "bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-indigo-900/20 dark:border-indigo-800/50 dark:text-indigo-400"
                              : "bg-slate-100 border-slate-200 text-slate-600 dark:bg-slate-800/50 dark:border-slate-700 dark:text-slate-400"
                          )}>
                            {member.role === 'COMPANY_ADMIN' && <Shield className="h-3 w-3" />}
                            {member.role.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="p-5 text-sm font-medium text-slate-500 dark:text-slate-400">
                          {new Date(member.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </td>
                        
                        {/* 🔥 UPDATED ACTIONS COLUMN WITH EDIT/DELETE ICONS */}
                        <td className="p-5 text-right pr-8">
                          <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              onClick={() => openEditModal(member)}
                              className="h-8 w-8 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                              title="Edit User"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              onClick={() => openDeleteModal(member)}
                              className="h-8 w-8 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                              title="Delete User"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                        
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* --- ADD USER MODAL --- */}
      <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
        <DialogContent className="sm:max-w-md bg-white dark:bg-slate-900 rounded-2xl border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden p-0 text-left">
          <div className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-800 p-6 pb-5">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold dark:text-slate-100 flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-blue-600 dark:text-blue-500" />
                Add Team Member
              </DialogTitle>
              <DialogDescription className="mt-1">
                Create a new login for an employee to access your workspace.
              </DialogDescription>
            </DialogHeader>
          </div>
          <form onSubmit={handleAddMember} className="p-6 space-y-5">
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">Email Address <span className="text-red-500">*</span></Label>
              <Input type="email" required value={newEmail} onChange={e => setNewEmail(e.target.value)} placeholder="employee@company.com" className="h-11 bg-slate-50 dark:bg-slate-950 dark:text-slate-100 border-slate-200 dark:border-slate-800 rounded-xl focus-visible:ring-blue-500" />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">Temporary Password <span className="text-red-500">*</span></Label>
              <Input type="password" required minLength={6} value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Minimum 6 characters" className="h-11 bg-slate-50 dark:bg-slate-950 dark:text-slate-100 border-slate-200 dark:border-slate-800 rounded-xl focus-visible:ring-blue-500" />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">Account Role</Label>
              <Select value={newRole} onValueChange={setNewRole}>
                <SelectTrigger className="h-11 bg-slate-50 dark:bg-slate-950 dark:text-slate-100 border-slate-200 dark:border-slate-800 rounded-xl focus-visible:ring-blue-500">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-xl border-slate-200 dark:bg-slate-900 dark:border-slate-800">
                  <SelectItem value="USER" className="dark:text-slate-100 dark:focus:bg-slate-800">Standard User (Can edit data)</SelectItem>
                  <SelectItem value="COMPANY_ADMIN" className="dark:text-slate-100 dark:focus:bg-slate-800">Company Admin (Can invite others)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="pt-6 flex justify-end gap-3">
              <Button type="button" variant="ghost" onClick={() => setIsAddModalOpen(false)} className="rounded-xl h-11 px-6 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">Cancel</Button>
              <Button type="submit" disabled={isSubmitting} className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-bold rounded-xl h-11 px-6 shadow-md transition-colors">
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                {isSubmitting ? "Creating..." : "Create User"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* --- EDIT USER MODAL --- */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="sm:max-w-md bg-white dark:bg-slate-900 rounded-2xl border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden p-0 text-left">
          <div className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-800 p-6 pb-5">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold dark:text-slate-100 flex items-center gap-2">
                <Pencil className="h-5 w-5 text-blue-600 dark:text-blue-500" />
                Edit Team Member
              </DialogTitle>
            </DialogHeader>
          </div>
          <form onSubmit={handleEditMember} className="p-6 space-y-5">
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">Email Address</Label>
              <Input type="email" required value={newEmail} onChange={e => setNewEmail(e.target.value)} className="h-11 bg-slate-50 dark:bg-slate-950 dark:text-slate-100 border-slate-200 dark:border-slate-800 rounded-xl focus-visible:ring-blue-500" />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">New Password <span className="text-xs font-normal opacity-70">(Leave blank to keep current)</span></Label>
              <Input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Enter new password" className="h-11 bg-slate-50 dark:bg-slate-950 dark:text-slate-100 border-slate-200 dark:border-slate-800 rounded-xl focus-visible:ring-blue-500" />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">Account Role</Label>
              <Select value={newRole} onValueChange={setNewRole}>
                <SelectTrigger className="h-11 bg-slate-50 dark:bg-slate-950 dark:text-slate-100 border-slate-200 dark:border-slate-800 rounded-xl focus-visible:ring-blue-500">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-xl border-slate-200 dark:bg-slate-900 dark:border-slate-800">
                  <SelectItem value="USER" className="dark:text-slate-100 dark:focus:bg-slate-800">Standard User (Can edit data)</SelectItem>
                  <SelectItem value="COMPANY_ADMIN" className="dark:text-slate-100 dark:focus:bg-slate-800">Company Admin (Can invite others)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="pt-6 flex justify-end gap-3">
              <Button type="button" variant="ghost" onClick={() => setIsEditModalOpen(false)} className="rounded-xl h-11 px-6 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">Cancel</Button>
              <Button type="submit" disabled={isSubmitting} className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-bold rounded-xl h-11 px-6 shadow-md transition-colors">
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                {isSubmitting ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* --- DELETE CONFIRMATION MODAL --- */}
      <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
        <DialogContent className="sm:max-w-md bg-white dark:bg-slate-900 rounded-2xl border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden p-6 text-center">
          <div className="flex justify-center mb-4 mt-2">
            <div className="h-16 w-16 bg-red-50 dark:bg-red-900/20 rounded-full flex items-center justify-center">
              <AlertTriangle className="h-8 w-8 text-red-600 dark:text-red-500" />
            </div>
          </div>
          <DialogHeader>
            <DialogTitle className="text-xl font-bold dark:text-slate-100 text-center">Remove Team Member?</DialogTitle>
            <DialogDescription className="mt-2 text-center text-slate-500 dark:text-slate-400">
              Are you sure you want to remove <span className="font-bold text-slate-700 dark:text-slate-300">{selectedUser?.email}</span> from your workspace? They will lose all access immediately.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-6 flex sm:justify-center gap-3 w-full">
            <Button type="button" variant="outline" onClick={() => setIsDeleteModalOpen(false)} className="w-full sm:w-auto rounded-xl bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 h-11">
              Cancel
            </Button>
            <Button onClick={handleDeleteMember} disabled={isSubmitting} className="w-full sm:w-auto bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl h-11 shadow-md transition-colors">
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              {isSubmitting ? "Removing..." : "Yes, Remove User"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
};

export default TeamManagementPage;