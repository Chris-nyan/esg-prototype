import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom'; // 🔥 ADD THIS LINE
import axios from 'axios';
import { Search, Plus, Building2, Loader2, Mail, Lock, Pencil, Trash2, Eye } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

const ManageCompaniesPage = () => {
  const [search, setSearch] = useState("");
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editCompanyId, setEditCompanyId] = useState(null); // Tracks if we are editing
  
  const [formData, setFormData] = useState({
    companyName: '',
    plan: 'Standard',
    adminEmail: '',
    adminPassword: ''
  });

  // Fetch real data from your Prisma database
  const fetchCompanies = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/admin/companies`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCompanies(res.data);
    } catch (err) {
      console.error("Failed to fetch companies:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanies();
  }, []);

  // Open modal for CREATING
  const handleOpenCreate = () => {
    setEditCompanyId(null);
    setFormData({ companyName: '', plan: 'Standard', adminEmail: '', adminPassword: '' });
    setIsModalOpen(true);
  };

  // Open modal for EDITING
  const handleOpenEdit = (company) => {
    setEditCompanyId(company.id);
    setFormData({ 
      companyName: company.name, 
      plan: company.plan || 'Standard', 
      adminEmail: '', // We hide these during edit
      adminPassword: '' 
    });
    setIsModalOpen(true);
  };

  // Handle both Create and Edit Submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const token = localStorage.getItem('token');
      
      if (editCompanyId) {
        // 🔥 UPDATE EXISTING COMPANY
        await axios.put(
          `${import.meta.env.VITE_API_URL}/api/admin/companies/${editCompanyId}`, 
          { name: formData.companyName, plan: formData.plan },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        alert("Company updated successfully!");
      } else {
        // 🔥 CREATE NEW COMPANY
        await axios.post(
          `${import.meta.env.VITE_API_URL}/api/admin/companies`, 
          formData,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        alert("Company and Admin User created successfully!");
      }

      setIsModalOpen(false);
      fetchCompanies(); // Refresh the list
      
    } catch (err) {
      alert(err.response?.data?.error || "Failed to save company");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle DELETE
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this company? All their data will be lost. This cannot be undone.")) return;
    
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${import.meta.env.VITE_API_URL}/api/admin/companies/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Remove from UI instantly
      setCompanies(companies.filter(c => c.id !== id));
      alert("Company deleted successfully.");
    } catch (err) {
      console.error(err);
      alert("Failed to delete company.");
    }
  };

  const filteredCompanies = companies.filter(company => 
    company.name.toLowerCase().includes(search.toLowerCase())
  );

  const navigate = useNavigate();
     
  return (
    <div className="space-y-8 fade-in animate-in duration-500 text-left">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">Manage Companies</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Add, update, or remove client workspaces.</p>
        </div>
        <Button 
          onClick={handleOpenCreate}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold h-11 px-6 rounded-xl shadow-md"
        >
          <Plus className="h-5 w-5 mr-2" /> Add Company
        </Button>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden transition-colors">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input 
              placeholder="Search companies..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 dark:text-slate-200 rounded-xl"
            />
          </div>
        </div>

        <div className="overflow-x-auto min-h-[300px]">
          {loading ? (
            <div className="flex h-[300px] items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-950/50 border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-500 uppercase tracking-wider">
                  <th className="p-4 pl-6">Company Name</th>
                  <th className="p-4">Plan</th>
                  <th className="p-4">Users</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Joined Date</th>
                  <th className="p-4 text-right pr-6">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                {filteredCompanies.length > 0 ? filteredCompanies.map((company) => (
                  <tr key={company.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="p-4 pl-6 flex items-center gap-3">
                      <div className="h-10 w-10 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg flex items-center justify-center">
                        <Building2 className="h-5 w-5" />
                      </div>
                      <span className="font-bold text-slate-900 dark:text-slate-100">{company.name}</span>
                    </td>
                    <td className="p-4 text-sm font-semibold text-slate-600 dark:text-slate-400">{company.plan || 'Standard'}</td>
                    <td className="p-4 text-sm font-medium text-slate-600 dark:text-slate-400">{company.users || 1}</td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 text-xs font-bold rounded-full ${['active', 'trialing'].includes(company.status) ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'}`}>
                        {{ active: 'Active', trialing: 'Trial', past_due: 'Past due', canceled: 'Cancelled', unpaid: 'Unpaid', incomplete: 'Incomplete', none: 'No subscription' }[company.status] || company.status}
                      </span>
                    </td>
                    <td className="p-4 text-sm font-medium text-slate-500">{company.joined || new Date().toLocaleDateString()}</td>
                    <td className="p-4 text-right pr-4">
                    <div className="flex justify-end gap-2">
                        {/* 🔥 THE NEW VIEW BUTTON */}
                        <Button variant="ghost" size="icon" className="text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30" onClick={() => navigate(`/admin/companies/${company.id}`)}>
                        <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30" onClick={() => handleOpenEdit(company)}>
                        <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30" onClick={() => handleDelete(company.id)}>
                        <Trash2 className="h-4 w-4" />
                        </Button>
                    </div>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan="6" className="p-8 text-center text-slate-500 dark:text-slate-400">
                      No companies found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* --- ADD / EDIT COMPANY MODAL --- */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[500px] bg-white dark:bg-slate-900 rounded-2xl border-slate-200 dark:border-slate-800">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-slate-900 dark:text-white">
              {editCompanyId ? "Edit Company" : "Create New Company"}
            </DialogTitle>
            <DialogDescription className="text-slate-500 dark:text-slate-400">
              {editCompanyId 
                ? "Update the workspace details below." 
                : "This will create a new workspace and generate the initial administrator account for the client."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6 mt-4">
            
            {/* Company Info */}
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">Workspace Details</h4>
              <div className="space-y-2">
                <Label>Company Name</Label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                  <Input 
                    required
                    placeholder="e.g. Acme Corp" 
                    value={formData.companyName}
                    onChange={(e) => setFormData({...formData, companyName: e.target.value})}
                    className="pl-10 h-12 bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            </div>

            {/* 🔥 Only show the Account section if we are CREATING a new company */}
            {!editCompanyId && (
              <div className="border-t border-slate-100 dark:border-slate-800 pt-6 space-y-4">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">Administrator Account</h4>
                <div className="space-y-2">
                  <Label>Admin Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                    <Input 
                      required
                      type="email"
                      placeholder="admin@acmecorp.com" 
                      value={formData.adminEmail}
                      onChange={(e) => setFormData({...formData, adminEmail: e.target.value})}
                      className="pl-10 h-12 bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Temporary Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                    <Input 
                      required
                      type="password"
                      placeholder="••••••••" 
                      value={formData.adminPassword}
                      onChange={(e) => setFormData({...formData, adminPassword: e.target.value})}
                      className="pl-10 h-12 bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting} className="bg-blue-600 hover:bg-blue-700 text-white font-bold h-10 px-6">
                {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : null}
                {isSubmitting ? 'Saving...' : editCompanyId ? 'Save Changes' : 'Create Workspace'}
              </Button>
            </div>

          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ManageCompaniesPage;