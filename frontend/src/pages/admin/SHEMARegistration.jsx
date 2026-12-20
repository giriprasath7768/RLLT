import React, { useState, useEffect, useRef } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Toast } from 'primereact/toast';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { Dialog } from 'primereact/dialog';
import { Dropdown } from 'primereact/dropdown';
import { InputSwitch } from 'primereact/inputswitch';
import { Paginator } from 'primereact/paginator';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExportOptionsModal from '../../components/ExportOptionsModal';
import { SHEMAUserService } from '../../services/shema_users';
import { LocationService } from '../../services/locations';
import { StudentService } from '../../services/studentService';
import '../../assets/css/AdminManagement.css';

export default function SHEMARegistration() {
    let emptyUser = {
        id: null,
        name: '',
        mobile_number: '',
        email: '',
        address: '',
        location_id: '',
        is_active: true
    };

    const [users, setUsers] = useState([]);
    const [locations, setLocations] = useState([]);
    const [userDialog, setUserDialog] = useState(false);
    const [deleteUserDialog, setDeleteUserDialog] = useState(false);
    const [user, setUser] = useState(emptyUser);
    const [selectedUsers, setSelectedUsers] = useState(null);
    const [saving, setSaving] = useState(false);

    const [assignChartDialog, setAssignChartDialog] = useState(false);
    const [confirmRemoveChartDialog, setConfirmRemoveChartDialog] = useState(false);
    const [availableCharts, setAvailableCharts] = useState([]);
    const [selectedChart, setSelectedChart] = useState(null);
    const [aStartDate, setAStartDate] = useState(() => new Date().toISOString().split('T')[0]);
    const [aEndDate, setAEndDate] = useState('');

    const [exportModalVisible, setExportModalVisible] = useState(false);

    const printColumns = [
        { field: 'name', header: 'Name' },
        { field: 'mobile_number', header: 'Mobile Number' },
        { field: 'email', header: 'Email ID' },
        { field: 'plain_password', header: 'Password' },
        { field: 'city', header: 'Location' },
        { field: 'country', header: 'Country' },
        { field: 'continent', header: 'Continent' },
        { field: 'address', header: 'Address' },
        { field: 'created_at', header: 'Created Date' },
        { field: 'assigned_chart_name', header: 'Assigned Chart' },
        { field: 'is_active', header: 'Status' }
    ];

    const [submitted, setSubmitted] = useState(false);
    const [globalFilter, setGlobalFilter] = useState(null);

    const [autoCountry, setAutoCountry] = useState('');
    const [autoContinent, setAutoContinent] = useState('');

    const groupedLocationOptions = React.useMemo(() => {
        const grouped = locations.reduce((acc, loc) => {
            if (!acc[loc.country]) {
                acc[loc.country] = { label: loc.country, items: [] };
            }
            acc[loc.country].items.push({ label: loc.city, value: loc.id });
            return acc;
        }, {});
        return Object.values(grouped).sort((a, b) => a.label.localeCompare(b.label));
    }, [locations]);

    const [first, setFirst] = useState(0);
    const [rows, setRows] = useState(10);

    const toast = useRef(null);

    useEffect(() => {
        loadData();
        StudentService.getAvailableCharts().then(data => {
            setAvailableCharts(data || []);
        }).catch(err => console.error('Failed to load charts:', err));
    }, []);

    useEffect(() => {
        if (!aStartDate) {
            setAEndDate('');
            return;
        }
        try {
            const start = new Date(aStartDate);
            if (isNaN(start.getTime())) throw new Error('Invalid date');
            const daysToAdd = (selectedChart && selectedChart.tracking_days) ? selectedChart.tracking_days - 1 : 29;
            if (daysToAdd < 0) return;
            const end = new Date(start);
            end.setDate(end.getDate() + daysToAdd);
            setAEndDate(end.toISOString().split('T')[0]);
        } catch (e) {
            setAEndDate('');
        }
    }, [aStartDate, selectedChart]);

    const loadData = () => {
        SHEMAUserService.getUsers().then(data => setUsers(Array.isArray(data) ? data : []));
        LocationService.getLocations().then(data => setLocations(Array.isArray(data) ? data : []));
    };

    const openNew = () => {
        setUser(emptyUser);
        setAutoCountry('');
        setAutoContinent('');
        setSubmitted(false);
        setUserDialog(true);
    };

    const hideDialog = () => {
        setSubmitted(false);
        setUserDialog(false);
    };

    const hideDeleteUserDialog = () => {
        setDeleteUserDialog(false);
    };

    const isValidEmail = (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((val || '').trim());

    const saveUser = async () => {
        setSubmitted(true);
        if (!user.name?.trim() || !user.mobile_number?.trim() || !isValidEmail(user.email) || !user.location_id) {
            toast.current?.show({
                severity: 'warn',
                summary: 'Validation Error',
                detail: 'Please enter Name, Mobile Number, a valid Email ID, and select a Location.',
                life: 3500
            });
            return;
        }

        try {
            setSaving(true);
            const payload = {
                name: user.name.trim(),
                mobile_number: user.mobile_number.trim(),
                email: user.email.trim(),
                address: user.address || '',
                location_id: user.location_id,
                is_active: user.is_active
            };
            if (user.id) {
                await SHEMAUserService.updateUser(user.id, payload);
                toast.current.show({ severity: 'success', summary: 'Successful', detail: 'SHEMA User Updated', life: 3000 });
            } else {
                await SHEMAUserService.createUser(payload);
                toast.current.show({
                    severity: 'success',
                    summary: 'Registered',
                    detail: 'SHEMA user created. Password has been generated and sent to their email ID.',
                    life: 4500
                });
            }
            loadData();
            setUserDialog(false);
            setUser(emptyUser);
        } catch (err) {
            const errorMsg = err.response?.data?.detail || 'Operation failed';
            toast.current.show({ severity: 'error', summary: 'Error', detail: errorMsg, life: 4000 });
        } finally {
            setSaving(false);
        }
    };

    const editUser = (usr) => {
        setUser({ ...usr });
        setAutoCountry(usr.country || '');
        setAutoContinent(usr.continent || '');
        setSubmitted(false);
        setUserDialog(true);
    };

    const confirmDeleteUser = (usr) => {
        setUser(usr);
        setDeleteUserDialog(true);
    };

    const deleteUser = () => {
        SHEMAUserService.deleteUser(user.id).then(() => {
            toast.current.show({ severity: 'success', summary: 'Successful', detail: 'SHEMA User Deleted', life: 3000 });
            loadData();
            setDeleteUserDialog(false);
            setUser(emptyUser);
        }).catch(err => {
            toast.current.show({ severity: 'error', summary: 'Error', detail: err.response?.data?.detail || 'Failed to delete user', life: 3000 });
        });
    };

    const onInputChange = (e, name) => {
        const val = (e.target && e.target.value) || '';
        setUser(prev => ({ ...prev, [name]: val }));
    };

    const onInputSwitchChange = (e, name) => {
        setUser(prev => ({ ...prev, [name]: e.value }));
    };

    const onLocationChange = (e) => {
        const locId = e.value;
        setUser(prev => ({ ...prev, location_id: locId }));

        const selectedLoc = locations.find(l => l.id === locId);
        if (selectedLoc) {
            setAutoCountry(selectedLoc.country);
            setAutoContinent(selectedLoc.continent);
        } else {
            setAutoCountry('');
            setAutoContinent('');
        }
    };

    const handleOpenAssignChart = () => {
        const selected = selectedUsers || [];
        if (selected.length === 0) {
            toast.current.show({ severity: 'warn', summary: 'No Selection', detail: 'Please select SHEMA users to assign a chart.', life: 3000 });
            return;
        }
        setAssignChartDialog(true);
    };

    const submitAssignChart = () => {
        if (!selectedChart || !aStartDate || !aEndDate) {
            toast.current.show({ severity: 'error', summary: 'Error', detail: 'Please complete all fields.', life: 3000 });
            return;
        }

        const selectedIds = (selectedUsers || []).map(s => s.id);
        const payload = {
            user_ids: selectedIds,
            chart_id: selectedChart.id,
            chart_type: selectedChart.chart_type,
            start_date: new Date(aStartDate).toISOString(),
            end_date: new Date(aEndDate).toISOString()
        };

        SHEMAUserService.bulkAssignChart(payload).then(res => {
            toast.current.show({ severity: 'success', summary: 'Assigned', detail: res.message, life: 3000 });
            setAssignChartDialog(false);
            setSelectedChart(null);
            setSelectedUsers([]);
            loadData();
        }).catch(err => {
            toast.current.show({ severity: 'error', summary: 'Error', detail: err.response?.data?.detail || 'Failed to assign chart', life: 3000 });
        });
    };

    const handleOpenRemoveChart = () => {
        const selected = selectedUsers || [];
        if (selected.length === 0) {
            toast.current.show({ severity: 'warn', summary: 'No Selection', detail: 'Please select SHEMA users to remove charts.', life: 3000 });
            return;
        }
        setConfirmRemoveChartDialog(true);
    };

    const submitRemoveChart = () => {
        const selectedIds = (selectedUsers || []).map(s => s.id);
        SHEMAUserService.bulkRemoveChart({ user_ids: selectedIds }).then(res => {
            toast.current.show({ severity: 'success', summary: 'Removed', detail: res.message, life: 3000 });
            setConfirmRemoveChartDialog(false);
            setSelectedUsers([]);
            loadData();
        }).catch(err => {
            toast.current.show({ severity: 'error', summary: 'Error', detail: err.response?.data?.detail || 'Failed to remove charts', life: 3000 });
        });
    };

    const actionBodyTemplate = (rowData) => {
        return (
            <div className="flex flex-row justify-center gap-3">
                <button type="button" onClick={() => editUser(rowData)} className="p-2 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-full transition-colors" title="Edit">
                    <i className="pi pi-pencil px-1"></i>
                </button>
                <button type="button" onClick={() => confirmDeleteUser(rowData)} className="p-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-full transition-colors" title="Delete">
                    <i className="pi pi-trash px-1"></i>
                </button>
            </div>
        );
    };

    const statusBodyTemplate = (rowData) => {
        return (
            <span className={`px-3 py-1 rounded-full text-xs font-bold ${rowData.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                {rowData.is_active ? 'ACTIVE' : 'INACTIVE'}
            </span>
        );
    };

    const assignedChartBodyTemplate = (rowData) => {
        if (!rowData.assigned_chart_id && !rowData.assigned_chart_type) {
            return <span className="text-red-500 font-bold text-[11px] italic tracking-wide">Chart need to be assigned</span>;
        }

        const chart = availableCharts.find(c => c.id === rowData.assigned_chart_id);
        if (chart) {
            return (
                <div className="flex flex-col">
                    <span className="text-blue-700 font-bold text-sm leading-tight">{chart.label}</span>
                    <span className="text-gray-500 text-[10px] font-bold uppercase tracking-widest">{rowData.assigned_chart_type}</span>
                </div>
            );
        }

        return (
            <div className="flex flex-col">
                <span className="text-gray-600 font-bold text-sm">Custom Chart</span>
                <span className="text-gray-500 text-[10px] font-bold uppercase tracking-widest">{rowData.assigned_chart_type}</span>
            </div>
        );
    };

    const topCardContent = (
        <div className="flex flex-wrap gap-4 w-full justify-start items-center">
            <div className="flex flex-wrap gap-2">
                <Button label="New SHEMA Register" icon="pi pi-plus" severity="success" onClick={openNew} className="hidden md:flex" />
            </div>
            <div className="flex flex-wrap gap-2">
                <Button label="Assign Chart" icon="pi pi-chart-line" severity="info" outlined onClick={handleOpenAssignChart} className="hidden md:flex" />
                <Button label="Remove Chart" icon="pi pi-eraser" severity="warning" outlined onClick={handleOpenRemoveChart} className="hidden md:flex" />
            </div>
            <Button label="Export" icon="pi pi-file-pdf" severity="help" onClick={() => setExportModalVisible(true)} className="ml-auto hidden md:flex" />
        </div>
    );

    const tableHeader = (
        <div className="flex justify-between items-center w-full">
            <h4 className="m-0 text-lg sm:text-xl font-bold text-black border-none">SHEMA Registered Users</h4>
            <span className="p-input-icon-left w-full md:w-auto relative flex items-center search-input-wrapper">
                <i className="pi pi-search absolute left-3 text-gray-400 z-10" />
                <InputText type="search" onInput={(e) => setGlobalFilter(e.target.value)} placeholder="Search..." className="w-full md:w-auto pl-10 text-black py-2 border border-gray-300 rounded-md" />
            </span>
        </div>
    );

    const deleteUserDialogFooter = (
        <React.Fragment>
            <Button label="No" icon="pi pi-times" outlined onClick={hideDeleteUserDialog} />
            <Button label="Yes" icon="pi pi-check" severity="danger" onClick={deleteUser} />
        </React.Fragment>
    );

    const filteredUsers = users.filter(usr => {
        if (!globalFilter) return true;
        const search = globalFilter.toLowerCase();
        return (
            (usr.name && usr.name.toLowerCase().includes(search)) ||
            (usr.mobile_number && usr.mobile_number.toLowerCase().includes(search)) ||
            (usr.email && usr.email.toLowerCase().includes(search)) ||
            (usr.address && usr.address.toLowerCase().includes(search)) ||
            (usr.city && usr.city.toLowerCase().includes(search)) ||
            (usr.country && usr.country.toLowerCase().includes(search)) ||
            (usr.continent && usr.continent.toLowerCase().includes(search))
        );
    });

    const paginatedDesktopUsers = filteredUsers.slice(first, first + rows);

    const handlePdfExport = (selectedFields) => {
        try {
            setExportModalVisible(false);
            const doc = new jsPDF('landscape', 'pt', 'a4');
            const activeColumns = printColumns.filter(col => selectedFields.includes(col.field));
            const exportColumns = activeColumns.map(col => ({ header: col.header, dataKey: col.field }));
            const data = filteredUsers.map(usr => {
                let row = {};
                activeColumns.forEach(col => {
                    if (col.field === 'is_active') row[col.field] = usr.is_active ? 'Active' : 'Inactive';
                    else if (col.field === 'created_at') row[col.field] = usr.created_at ? new Date(usr.created_at).toLocaleDateString() : '-';
                    else if (col.field === 'assigned_chart_name') {
                        if (!usr.assigned_chart_id && !usr.assigned_chart_type) {
                            row[col.field] = 'Chart need to be assigned';
                        } else {
                            const chart = availableCharts.find(c => c.id === usr.assigned_chart_id);
                            row[col.field] = chart ? `${chart.label} (${usr.assigned_chart_type})` : `Custom Chart (${usr.assigned_chart_type})`;
                        }
                    } else {
                        row[col.field] = usr[col.field] || '-';
                    }
                });
                return row;
            });
            const today = new Date();
            const dateStr = today.toISOString().split('T')[0];
            const filename = `SHEMA_Registered_Users_${dateStr}.pdf`;
            autoTable(doc, {
                columns: exportColumns,
                body: data,
                margin: { top: 60, bottom: 40 },
                theme: 'grid',
                headStyles: { fillColor: [6, 2, 56] },
                didDrawPage: function (hookData) {
                    doc.setFontSize(16);
                    doc.text('SHEMA Registered Users Report', hookData.settings.margin.left, 30);
                }
            });
            doc.save(filename);
        } catch (error) {
            console.error('PDF Generation failed:', error);
        }
    };

    return (
        <div className="p-4 sm:p-8 bg-white min-h-screen">
            <Toast ref={toast} />
            <div className="card border border-gray-100 rounded-xl p-4 sm:p-6 shadow-sm">
                <div className="bg-white border border-gray-200 shadow-sm rounded-xl p-4 mb-4">
                    {topCardContent}
                </div>

                {/* Mobile Action Bar */}
                <div className="block md:hidden mb-4 bg-gray-50 border border-gray-100 rounded-xl p-3">
                    <div className="grid grid-cols-2 gap-2">
                        <Button label="New SHEMA Register" icon="pi pi-plus" severity="success" onClick={openNew} className="w-full text-xs font-bold py-2 rounded-lg" />
                        <Button label="Export PDF" icon="pi pi-file-pdf" severity="help" onClick={() => setExportModalVisible(true)} className="w-full text-xs font-bold py-2 rounded-lg" />
                        <Button label="Assign Chart" icon="pi pi-chart-line" severity="info" outlined onClick={handleOpenAssignChart} className="w-full text-xs font-bold py-2 rounded-lg" />
                        <Button label="Remove Chart" icon="pi pi-eraser" severity="warning" outlined onClick={handleOpenRemoveChart} className="w-full text-xs font-bold py-2 rounded-lg" />
                    </div>
                    {selectedUsers && selectedUsers.length > 0 && (
                        <div className="mt-2 text-center text-xs text-blue-700 bg-blue-50 py-1.5 rounded-lg font-bold border border-blue-100 animate-pulse">
                            {selectedUsers.length} user(s) selected for chart actions
                        </div>
                    )}
                </div>

                <div className="bg-white shadow-sm border border-gray-100 mb-8 hidden md:block">
                    <DataTable
                        value={paginatedDesktopUsers}
                        selection={selectedUsers}
                        onSelectionChange={(e) => setSelectedUsers(e.value)}
                        dataKey="id"
                        header={tableHeader}
                        responsiveLayout="stack"
                        breakpoint="960px"
                        emptyMessage="No SHEMA users found."
                        className="custom-admin-table"
                        rowClassName={() => 'bg-white'}
                    >
                        <Column headerClassName="admin-table-header" selectionMode="multiple" headerStyle={{ width: '3rem' }}></Column>
                        <Column headerClassName="admin-table-header" field="name" header="Name" sortable body={(rowData) => <span className="font-bold text-gray-800">{rowData.name}</span>} />
                        <Column headerClassName="admin-table-header" field="mobile_number" header="Mobile Number" sortable body={(rowData) => <span className="font-bold text-gray-800">{rowData.mobile_number}</span>} />
                        <Column headerClassName="admin-table-header" field="email" header="Email ID" sortable body={(rowData) => <span className="font-medium text-gray-700">{rowData.email}</span>} />
                        <Column headerClassName="admin-table-header" field="plain_password" header="Password" body={(rowData) => <span className="font-mono text-blue-600 font-bold bg-blue-50 px-2 py-1 rounded">{rowData.plain_password || '-'}</span>} />
                        <Column headerClassName="admin-table-header" header="Location (City)" body={(rowData) => (
                            <div className="flex flex-col">
                                <span className="font-bold text-gray-800">{rowData.city || '-'}</span>
                                {(rowData.country || rowData.continent) && (
                                    <span className="text-[11px] text-gray-500">{[rowData.country, rowData.continent].filter(Boolean).join(', ')}</span>
                                )}
                            </div>
                        )} />
                        <Column headerClassName="admin-table-header" field="address" header="Address" body={(rowData) => <span className="font-medium text-gray-700">{rowData.address || '-'}</span>} />
                        <Column headerClassName="admin-table-header" field="created_at" header="Created Date" sortable body={(rowData) => <span className="font-bold text-gray-800">{rowData.created_at ? new Date(rowData.created_at).toLocaleDateString() : '-'}</span>} />
                        <Column headerClassName="admin-table-header" header="Assigned Chart" body={assignedChartBodyTemplate} style={{ minWidth: '13rem', maxWidth: '20rem' }} />
                        <Column headerClassName="admin-table-header" field="is_active" header="Status" sortable body={statusBodyTemplate} />
                        <Column headerClassName="admin-table-header" header="Actions" body={actionBodyTemplate} exportable={false} align="center" style={{ minWidth: '8rem' }} />
                    </DataTable>
                </div>

                {/* Mobile Card List */}
                <div className="block md:hidden space-y-3">
                    {filteredUsers.length > 0 ? (
                        filteredUsers.slice(first, first + rows).map((item, index) => {
                            const isSelected = selectedUsers?.some(u => u.id === item.id);
                            return (
                                <div
                                    key={item.id || index}
                                    className={`bg-white rounded-2xl shadow-sm p-4 border transition-all flex flex-col gap-3.5 cursor-pointer ${
                                        isSelected ? 'border-blue-500 ring-2 ring-blue-100 bg-blue-50/5' : 'border-gray-100'
                                    }`}
                                    onClick={() => {
                                        const currentSelected = selectedUsers || [];
                                        if (isSelected) {
                                            setSelectedUsers(currentSelected.filter(u => u.id !== item.id));
                                        } else {
                                            setSelectedUsers([...currentSelected, item]);
                                        }
                                    }}
                                >
                                    <div className="flex justify-between items-start">
                                        <div className="flex items-center gap-2">
                                            <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${
                                                isSelected ? 'bg-blue-600 border-blue-600 text-white' : 'border-gray-300 bg-white'
                                            }`}>
                                                {isSelected && <i className="pi pi-check text-[10px] font-bold"></i>}
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-base text-gray-800 m-0 leading-tight">{item.name}</h4>
                                                <div className="text-xs text-gray-500 font-bold mt-0.5">{item.mobile_number}</div>
                                                <div className="text-xs text-blue-600 mt-0.5 break-all">{item.email}</div>
                                            </div>
                                        </div>
                                        <span className="text-[11px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-bold">#{first + index + 1}</span>
                                    </div>

                                    <div className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs border-t border-gray-50 pt-3">
                                        <div>
                                            <div className="text-gray-400 font-medium mb-0.5">Password</div>
                                            <span className="font-mono text-blue-600 font-bold bg-blue-50 px-2 py-0.5 rounded text-[11px] inline-block">
                                                {item.plain_password || '-'}
                                            </span>
                                        </div>
                                        <div>
                                            <div className="text-gray-400 font-medium mb-0.5">Location</div>
                                            <div className="text-gray-700 font-bold">{[item.city, item.country].filter(Boolean).join(', ') || '-'}</div>
                                        </div>
                                        <div className="col-span-2">
                                            <div className="text-gray-400 font-medium mb-0.5">Assigned Chart</div>
                                            <div>{assignedChartBodyTemplate(item)}</div>
                                        </div>
                                        <div>
                                            <div className="text-gray-400 font-medium mb-0.5 font-bold">Status</div>
                                            <div>{statusBodyTemplate(item)}</div>
                                        </div>
                                        <div>
                                            <div className="text-gray-400 font-medium mb-0.5 font-bold">Created Date</div>
                                            <div className="text-gray-700 font-bold">{item.created_at ? new Date(item.created_at).toLocaleDateString() : '-'}</div>
                                        </div>
                                    </div>

                                    <div className="border-t border-gray-100 pt-3 mt-1 flex justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                                        <Button label="Edit" icon="pi pi-pencil" outlined size="small" className="text-xs font-bold" onClick={() => editUser(item)} />
                                        <Button label="Delete" icon="pi pi-trash" outlined severity="danger" size="small" className="text-xs font-bold" onClick={() => confirmDeleteUser(item)} />
                                    </div>
                                </div>
                            );
                        })
                    ) : (
                        <div className="text-center p-8 text-gray-500 bg-white rounded-xl border border-gray-100 shadow-sm">
                            No SHEMA users found.
                        </div>
                    )}

                    {filteredUsers.length > 0 && (
                        <div className="bg-white border border-gray-200 shadow-sm rounded-xl p-2 mt-4">
                            <Paginator
                                first={first}
                                rows={rows}
                                totalRecords={filteredUsers.length}
                                onPageChange={(e) => { setFirst(e.first); setRows(e.rows); }}
                                template="PrevPageLink PageLinks NextPageLink"
                            />
                        </div>
                    )}
                </div>

                <div className="bg-white border border-gray-200 shadow-sm rounded-xl p-2 mt-4 hidden md:block">
                    <Paginator
                        first={first}
                        rows={rows}
                        totalRecords={filteredUsers.length}
                        rowsPerPageOptions={[5, 10, 25]}
                        onPageChange={(e) => { setFirst(e.first); setRows(e.rows); }}
                        template="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport RowsPerPageDropdown"
                        currentPageReportTemplate="Showing {first} to {last} of {totalRecords} users"
                    />
                </div>
            </div>

            {/* New / Edit SHEMA Register Dialog */}
            <Dialog
                visible={userDialog}
                breakpoints={{ '960px': '75vw', '641px': '95vw' }}
                modal
                className="p-fluid custom-admin-dialog max-w-2xl w-full"
                onHide={hideDialog}
                showHeader={false}
                contentClassName="rounded-3xl overflow-hidden bg-[#060238] p-0"
            >
                <div className="p-4 sm:p-6">
                    <div className="bg-white rounded-2xl shadow-[0_4px_20px_-4px_rgba(0,0,0,0.1)] border border-gray-200 p-6 sm:p-8">
                        <div className="flex justify-between items-center mb-6 border-b border-gray-100 pb-4">
                            <div>
                                <h2 className="text-xl font-bold text-gray-800 m-0">
                                    {user.id ? 'Edit SHEMA User Details' : 'New SHEMA Register'}
                                </h2>
                                {!user.id && (
                                    <p className="text-xs text-gray-500 mt-1 mb-0">
                                        A password will be automatically generated and emailed to the user upon saving.
                                    </p>
                                )}
                            </div>
                            <Button icon="pi pi-times" rounded text severity="secondary" aria-label="Cancel" onClick={hideDialog} className="w-8 h-8 p-0" />
                        </div>

                        <div className="field mb-4">
                            <label htmlFor="shema_name" className="font-semibold block mb-1 text-sm text-gray-700">Name *</label>
                            <InputText
                                id="shema_name"
                                value={user.name}
                                onChange={(e) => onInputChange(e, 'name')}
                                placeholder="Enter full name"
                                required
                                autoFocus
                                className={submitted && !user.name?.trim() ? 'p-invalid' : ''}
                            />
                            {submitted && !user.name?.trim() && <small className="p-error">Name is required.</small>}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                            <div className="field mb-0">
                                <label htmlFor="shema_mobile" className="font-semibold block mb-1 text-sm text-gray-700">Mobile Number *</label>
                                <InputText
                                    id="shema_mobile"
                                    value={user.mobile_number}
                                    onChange={(e) => onInputChange(e, 'mobile_number')}
                                    placeholder="Enter mobile number"
                                    keyfilter="num"
                                    className={submitted && !user.mobile_number?.trim() ? 'p-invalid' : ''}
                                />
                                {submitted && !user.mobile_number?.trim() && <small className="p-error">Mobile Number is required.</small>}
                            </div>
                            <div className="field mb-0">
                                <label htmlFor="shema_email" className="font-semibold block mb-1 text-sm text-gray-700">Email ID *</label>
                                <InputText
                                    id="shema_email"
                                    type="email"
                                    value={user.email}
                                    onChange={(e) => onInputChange(e, 'email')}
                                    placeholder="user@example.com"
                                    required
                                    className={submitted && !isValidEmail(user.email) ? 'p-invalid' : ''}
                                />
                                {submitted && !isValidEmail(user.email) && <small className="p-error">A valid Email ID is required.</small>}
                            </div>
                        </div>

                        <div className="field mb-4 text-gray-700">
                            <label htmlFor="shema_address" className="font-semibold block mb-1 text-sm text-gray-700">Address</label>
                            <InputTextarea
                                id="shema_address"
                                value={user.address || ''}
                                onChange={(e) => onInputChange(e, 'address')}
                                placeholder="Enter address"
                                rows={2}
                                cols={20}
                            />
                        </div>

                        <div className="formgrid grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                            <div className="field col-span-1">
                                <label htmlFor="shema_location_id" className="font-semibold block mb-1 text-sm text-gray-700">Location *</label>
                                <Dropdown
                                    id="shema_location_id"
                                    value={user.location_id}
                                    options={groupedLocationOptions}
                                    optionGroupLabel="label"
                                    optionGroupChildren="items"
                                    optionLabel="label"
                                    optionValue="value"
                                    onChange={onLocationChange}
                                    placeholder="Select Location"
                                    filter
                                    className={`w-full ${submitted && !user.location_id ? 'p-invalid' : ''}`}
                                    panelClassName="md:w-[22rem]"
                                />
                                {submitted && !user.location_id && <small className="p-error">Location is required.</small>}
                            </div>
                            <div className="field col-span-1">
                                <label htmlFor="shema_autoCountry" className="font-semibold block mb-1 text-sm text-gray-700">Country</label>
                                <InputText id="shema_autoCountry" value={autoCountry} disabled className="bg-gray-100/70 border-gray-200 text-gray-700 font-medium w-full" />
                            </div>
                            <div className="field col-span-1">
                                <label htmlFor="shema_autoContinent" className="font-semibold block mb-1 text-sm text-gray-700">Continent</label>
                                <InputText id="shema_autoContinent" value={autoContinent} disabled className="bg-gray-100/70 border-gray-200 text-gray-700 font-medium w-full" />
                            </div>
                        </div>

                        <div className="formgrid grid">
                            <div className="field col-12 mb-4">
                                <label className="text-gray-700 font-semibold mb-2 block">Account Status</label>
                                <div className="flex items-center gap-3 bg-gray-50 p-3 rounded-xl border border-gray-100">
                                    <InputSwitch id="shema_is_active" checked={user.is_active} onChange={(e) => onInputSwitchChange(e, 'is_active')} className="custom-switch" />
                                    <span className={`font-medium ${user.is_active ? 'text-green-600' : 'text-gray-500'}`}>
                                        {user.is_active ? 'Active Account' : 'Inactive Account'}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-gray-100">
                            <Button label="Cancel" onClick={hideDialog} disabled={saving} className="bg-white text-gray-700 hover:bg-gray-50 border border-gray-300 w-auto px-6 h-10 shadow-sm transition-colors" />
                            <Button label="Save" severity="success" onClick={saveUser} loading={saving} className="bg-blue-600 text-white hover:bg-blue-700 border border-blue-600 w-auto px-6 h-10 shadow-sm transition-colors" />
                        </div>
                    </div>
                </div>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <Dialog visible={deleteUserDialog} style={{ width: '32rem' }} breakpoints={{ '960px': '75vw', '641px': '90vw' }} header="Confirm Deletion" modal className="custom-admin-dialog" footer={deleteUserDialogFooter} onHide={hideDeleteUserDialog}>
                <div className="confirmation-content flex items-center gap-3">
                    <i className="pi pi-exclamation-triangle mr-3 text-red-500" style={{ fontSize: '2rem' }} />
                    {user && (
                        <span>
                            Are you sure you want to delete SHEMA user <b>{user.name}</b>?
                        </span>
                    )}
                </div>
            </Dialog>

            {/* Assign Chart Dialog */}
            <Dialog
                visible={assignChartDialog}
                breakpoints={{ '960px': '75vw', '641px': '95vw' }}
                modal
                className="p-fluid custom-admin-dialog max-w-lg w-full"
                onHide={() => setAssignChartDialog(false)}
                showHeader={false}
                contentClassName="rounded-3xl overflow-hidden bg-[#060238] p-0"
            >
                <div className="p-4 sm:p-6">
                    <div className="bg-white rounded-2xl shadow-[0_4px_20px_-4px_rgba(0,0,0,0.1)] border border-gray-200 p-6">
                        <div className="flex justify-between items-center mb-5 border-b border-gray-100 pb-3">
                            <h2 className="text-lg font-bold text-gray-800 m-0">Assign Training Chart</h2>
                            <Button icon="pi pi-times" rounded text severity="secondary" aria-label="Close" onClick={() => setAssignChartDialog(false)} className="w-8 h-8 p-0" />
                        </div>

                        <div className="flex flex-col gap-4">
                            <div className="field mb-0">
                                <label htmlFor="shemaAssignChartSelect" className="font-semibold block mb-2 text-sm text-gray-700">Available Charts *</label>
                                <Dropdown
                                    id="shemaAssignChartSelect"
                                    value={selectedChart}
                                    options={availableCharts}
                                    onChange={(e) => setSelectedChart(e.value)}
                                    optionLabel="label"
                                    placeholder="Select a Chart..."
                                    filter
                                    className="w-full"
                                />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label htmlFor="shemaStartDate" className="font-semibold block mb-2 text-sm text-gray-700">Start Date *</label>
                                    <input
                                        id="shemaStartDate"
                                        type="date"
                                        value={aStartDate}
                                        onChange={(e) => setAStartDate(e.target.value)}
                                        className="w-full p-2 border border-gray-300 rounded-md text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        required
                                    />
                                </div>
                                <div>
                                    <label htmlFor="shemaEndDate" className="font-semibold block mb-2 text-sm text-gray-700">End Date (Auto)</label>
                                    <input
                                        id="shemaEndDate"
                                        type="date"
                                        value={aEndDate}
                                        readOnly
                                        className="w-full p-2 border border-gray-200 rounded-md bg-gray-50 text-gray-900"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
                            <Button label="Cancel" onClick={() => setAssignChartDialog(false)} className="bg-white text-gray-700 hover:bg-gray-50 border border-gray-300 w-auto px-5 h-10" />
                            <Button label="Assign" icon="pi pi-check" severity="success" onClick={submitAssignChart} className="bg-blue-600 text-white hover:bg-blue-700 border border-blue-600 w-auto px-5 h-10" />
                        </div>
                    </div>
                </div>
            </Dialog>

            {/* Confirm Remove Chart Dialog */}
            <Dialog
                visible={confirmRemoveChartDialog}
                breakpoints={{ '960px': '75vw', '641px': '95vw' }}
                modal
                className="custom-admin-dialog max-w-md w-full"
                onHide={() => setConfirmRemoveChartDialog(false)}
                showHeader={false}
                contentClassName="rounded-3xl overflow-hidden bg-[#060238] p-0"
            >
                <div className="p-4 sm:p-5">
                    <div className="bg-white rounded-2xl border border-gray-200 p-6">
                        <div className="flex justify-between items-center mb-4 border-b border-gray-100 pb-3">
                            <h2 className="text-lg font-bold text-gray-800 m-0">Confirm Chart Removal</h2>
                            <Button icon="pi pi-times" rounded text severity="secondary" aria-label="Close" onClick={() => setConfirmRemoveChartDialog(false)} className="w-8 h-8 p-0" />
                        </div>
                        <div className="flex items-center gap-3 mb-5">
                            <i className="pi pi-exclamation-triangle text-red-500" style={{ fontSize: '2rem' }} />
                            <span className="text-sm text-gray-700">
                                Are you sure you want to completely <b>remove</b> all assigned charts from the selected SHEMA user(s)?
                            </span>
                        </div>
                        <div className="flex justify-end gap-3 pt-3 border-t border-gray-100">
                            <Button label="No" icon="pi pi-times" outlined onClick={() => setConfirmRemoveChartDialog(false)} />
                            <Button label="Yes" icon="pi pi-check" severity="danger" onClick={submitRemoveChart} />
                        </div>
                    </div>
                </div>
            </Dialog>

            <ExportOptionsModal
                visible={exportModalVisible}
                onHide={() => setExportModalVisible(false)}
                columns={printColumns}
                onExport={handlePdfExport}
            />
        </div>
    );
}
