import 'dart:io';

import '../../domain/models/erp_models.dart';
import '../services/api_client.dart';

class ErpRepository {
  ErpRepository({required this._apiClient});

  final ApiClient _apiClient;

  // --- Delivery Challans ---
  Future<List<ChallanItem>> fetchChallans() async {
    final data = await _apiClient.get('/api/admin/challans');
    return ((data['challans'] as List?) ?? const [])
        .map((e) => ChallanItem.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<void> createChallan({
    required String customerId,
    required String challanType,
    required String reason,
    String? transporterName,
    String? vehicleNumber,
    String? notes,
    required List<Map<String, dynamic>> items,
  }) async {
    await _apiClient.post(
      '/api/admin/challans/create',
      body: {
        'customerId': customerId,
        'challanType': challanType,
        'reason': reason,
        'transporterName': transporterName,
        'vehicleNumber': vehicleNumber,
        'notes': notes,
        'items': items,
      },
    );
  }

  // --- Inventory & Serials ---
  Future<List<ProductItem>> fetchProducts() async {
    final data = await _apiClient.get('/api/admin/inventory');
    return ((data['products'] as List?) ?? const [])
        .map((e) => ProductItem.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<void> createProduct({
    required String name,
    required String sku,
    required String category,
    required String hsnCode,
    String? description,
    required double purchasePrice,
    required double sellingPrice,
    required String unit,
    required int currentStock,
    required int minStockAlert,
  }) async {
    await _apiClient.post(
      '/api/admin/products/create',
      body: {
        'name': name,
        'sku': sku,
        'category': category,
        'hsnCode': hsnCode,
        'description': description,
        'purchasePrice': purchasePrice,
        'sellingPrice': sellingPrice,
        'unit': unit,
        'currentStock': currentStock,
        'minStockAlert': minStockAlert,
      },
    );
  }

  Future<List<SerialItem>> fetchSerials() async {
    final data = await _apiClient.get('/api/admin/inventory/serials');
    return ((data['serials'] as List?) ?? const [])
        .map((e) => SerialItem.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<void> createSerial({
    required String productId,
    required String serialNumber,
    String? imei,
    String status = 'IN_STOCK',
    String? warrantyExpiry,
    bool incrementStock = true,
    String? notes,
  }) async {
    await _apiClient.post(
      '/api/admin/inventory/serials',
      body: {
        'productId': productId,
        'serialNumber': serialNumber,
        'imei': imei,
        'status': status,
        'warrantyExpiry': warrantyExpiry,
        'incrementStock': incrementStock,
        'notes': notes,
      },
    );
  }

  // --- AMC & Service Desk ---
  Future<
      ({
        List<AmcContractItem> contracts,
        List<ServiceTicketItem> tickets,
        List<({String id, String name})> customers,
        List<String> staffNames,
      })> fetchAmcAndTickets() async {
    final data = await _apiClient.get('/api/admin/amc');
    final contracts = ((data['contracts'] as List?) ?? const [])
        .map((e) => AmcContractItem.fromJson(e as Map<String, dynamic>))
        .toList();
    final tickets = ((data['tickets'] as List?) ?? const [])
        .map((e) => ServiceTicketItem.fromJson(e as Map<String, dynamic>))
        .toList();
    final customers = ((data['customers'] as List?) ?? const [])
        .map(
          (e) => (
            id: ((e as Map)['id'] ?? '').toString(),
            name: (e['companyName'] ?? '').toString(),
          ),
        )
        .where((c) => c.id.isNotEmpty)
        .toList();
    final staffNames = ((data['staffNames'] as List?) ?? const [])
        .map((e) => e.toString())
        .where((s) => s.isNotEmpty)
        .toList();
    return (
      contracts: contracts,
      tickets: tickets,
      customers: customers,
      staffNames: staffNames,
    );
  }

  Future<void> createAmcContract({
    required String customerId,
    required String title,
    required String startDate,
    required String endDate,
    required String visitFrequency,
    required double contractValue,
    String? notes,
  }) async {
    await _apiClient.post(
      '/api/admin/amc',
      body: {
        'type': 'contract',
        'customerId': customerId,
        'title': title,
        'startDate': startDate,
        'endDate': endDate,
        'visitFrequency': visitFrequency,
        'contractValue': contractValue,
        'notes': notes,
      },
    );
  }

  Future<void> updateAmcContract({
    required String id,
    required String title,
    required String startDate,
    required String endDate,
    required String visitFrequency,
    required double contractValue,
    required String status,
    String? notes,
  }) async {
    await _apiClient.patch(
      '/api/admin/amc',
      body: {
        'type': 'contract',
        'id': id,
        'title': title,
        'startDate': startDate,
        'endDate': endDate,
        'visitFrequency': visitFrequency,
        'contractValue': contractValue,
        'status': status,
        'notes': notes,
      },
    );
  }

  Future<void> createServiceTicket({
    required String customerId,
    String? amcId,
    required String issueTitle,
    required String description,
    required String priority,
    String? assignedTo,
  }) async {
    await _apiClient.post(
      '/api/admin/amc',
      body: {
        'type': 'ticket',
        'customerId': customerId,
        'amcId': amcId,
        'issueTitle': issueTitle,
        'description': description,
        'priority': priority,
        'assignedTo': assignedTo,
      },
    );
  }

  Future<void> updateServiceTicket({
    required String id,
    required String status,
    required String priority,
    String? assignedTo,
    String? resolutionNotes,
  }) async {
    await _apiClient.patch(
      '/api/admin/amc',
      body: {
        'type': 'ticket',
        'id': id,
        'status': status,
        'priority': priority,
        'assignedTo': assignedTo,
        'resolutionNotes': resolutionNotes,
      },
    );
  }

  Future<void> createPurchase({
    required String billNumber,
    required String vendorName,
    String? vendorGstin,
    String? vendorState,
    required String billDate,
    required double subtotal,
    required double taxRate,
    required String gstType,
    required bool itcEligible,
    required String paymentStatus,
    String? notes,
  }) async {
    await _apiClient.post(
      '/api/admin/purchases',
      body: {
        'billNumber': billNumber,
        'vendorName': vendorName,
        'vendorGstin': vendorGstin,
        'vendorState': vendorState,
        'billDate': billDate,
        'subtotal': subtotal,
        'taxRate': taxRate,
        'gstType': gstType,
        'itcEligible': itcEligible,
        'paymentStatus': paymentStatus,
        'notes': notes,
      },
    );
  }

  // --- Expenses ---
  Future<
      ({
        double totalExpenses,
        double pendingReimbursements,
        List<String> staffNames,
        List<ExpenseItem> expenses,
      })> fetchExpenses() async {
    final data = await _apiClient.get('/api/admin/expenses');
    final total = (data['totalExpenses'] is num)
        ? (data['totalExpenses'] as num).toDouble()
        : 0.0;
    final pending = (data['pendingReimbursements'] is num)
        ? (data['pendingReimbursements'] as num).toDouble()
        : 0.0;
    final staff = ((data['staffNames'] as List?) ?? const [])
        .map((e) => e.toString())
        .where((e) => e.isNotEmpty)
        .toList();
    final list = ((data['expenses'] as List?) ?? const [])
        .map((e) => ExpenseItem.fromJson(e as Map<String, dynamic>))
        .toList();
    return (
      totalExpenses: total,
      pendingReimbursements: pending,
      staffNames: staff,
      expenses: list,
    );
  }

  Future<void> createExpense({
    required String category,
    required double amount,
    required String description,
    required String paymentMode,
    String? expenseDate,
    String? vendorName,
    String? paidBy,
    String? billNumber,
    String? referenceNo,
    String reimbursementStatus = 'COMPANY_PAID',
    String? notes,
    File? receiptFile,
  }) async {
    final fields = <String, String>{
      'category': category,
      'amount': amount.toString(),
      'description': description,
      'paymentMode': paymentMode,
      'reimbursementStatus': reimbursementStatus,
      'expenseDate': ?expenseDate,
      'vendorName': ?vendorName,
      'paidBy': ?paidBy,
      'billNumber': ?billNumber,
      'referenceNo': ?referenceNo,
      'notes': ?notes,
    };

    if (receiptFile != null) {
      await _apiClient.uploadMultipartFiles(
        '/api/admin/expenses/create',
        fields: fields,
        files: [receiptFile],
        fileFieldName: 'receipt',
        method: 'POST',
      );
    } else {
      await _apiClient.post(
        '/api/admin/expenses/create',
        body: {
          ...fields,
          'amount': amount,
        },
      );
    }
  }

  Future<void> updateExpense({
    required String id,
    required String category,
    required double amount,
    required String description,
    required String paymentMode,
    required String expenseDate,
    String? vendorName,
    String? paidBy,
    String? billNumber,
    String? referenceNo,
    String reimbursementStatus = 'COMPANY_PAID',
    String? notes,
    File? receiptFile,
    bool removeReceipt = false,
  }) async {
    final fields = <String, String>{
      'category': category,
      'amount': amount.toString(),
      'description': description,
      'paymentMode': paymentMode,
      'expenseDate': expenseDate,
      'vendorName': vendorName ?? '',
      'paidBy': paidBy ?? '',
      'billNumber': billNumber ?? '',
      'referenceNo': referenceNo ?? '',
      'reimbursementStatus': reimbursementStatus,
      'notes': notes ?? '',
      if (removeReceipt) 'removeReceipt': 'true',
    };

    if (receiptFile != null) {
      await _apiClient.uploadMultipartFiles(
        '/api/admin/expenses/$id',
        fields: fields,
        files: [receiptFile],
        fileFieldName: 'receipt',
        method: 'PATCH',
      );
    } else {
      await _apiClient.patch(
        '/api/admin/expenses/$id',
        body: {
          ...fields,
          'amount': amount,
          'removeReceipt': removeReceipt,
        },
      );
    }
  }

  Future<File> downloadExpenseReceipt(ExpenseItem expense) {
    final fallbackName = 'Expense_Receipt_${expense.id}.pdf';
    return _apiClient.downloadBinaryFile(
      '/api/admin/expenses/${expense.id}/receipt?download=1',
      suggestedFileName: expense.receiptName?.isNotEmpty == true
          ? expense.receiptName!
          : fallbackName,
    );
  }

  // --- Purchases & ITC ---
  Future<({double totalPurchases, double totalItc, List<PurchaseItem> purchases})>
      fetchPurchases() async {
    final data = await _apiClient.get('/api/admin/purchases');
    final totalPurchases = (data['totalPurchases'] is num)
        ? (data['totalPurchases'] as num).toDouble()
        : 0.0;
    final totalItc = (data['totalItc'] is num)
        ? (data['totalItc'] as num).toDouble()
        : 0.0;
    final list = ((data['purchases'] as List?) ?? const [])
        .map((e) => PurchaseItem.fromJson(e as Map<String, dynamic>))
        .toList();
    return (
      totalPurchases: totalPurchases,
      totalItc: totalItc,
      purchases: list,
    );
  }

  // --- 1-Click CA GST Return Export (.xlsx) ---
  Future<File> downloadGstReturn({required String type}) {
    final stamp = DateTime.now().toIso8601String().substring(0, 7);
    final filename = type == 'gstr3b'
        ? 'GARVIX_GSTR3B_Summary_$stamp.xlsx'
        : 'GARVIX_GSTR1_Return_$stamp.xlsx';
    return _apiClient.downloadBinaryFile(
      '/api/admin/gst-export?type=$type',
      suggestedFileName: filename,
    );
  }

  // --- Company Settings & Security ---
  Future<CompanySettingsModel> fetchSettings() async {
    final data = await _apiClient.get('/api/admin/settings');
    return CompanySettingsModel.fromJson(
      (data['settings'] as Map<String, dynamic>?) ?? const {},
    );
  }

  Future<CompanySettingsModel> updateSettings(
    CompanySettingsModel settings,
  ) async {
    final data = await _apiClient.post(
      '/api/admin/settings',
      body: settings.toJson(),
    );
    return CompanySettingsModel.fromJson(
      (data['settings'] as Map<String, dynamic>?) ?? settings.toJson(),
    );
  }

  Future<void> changePassword({
    required String currentPassword,
    required String newPassword,
  }) async {
    await _apiClient.post(
      '/api/admin/auth/change-password',
      body: {
        'currentPassword': currentPassword,
        'newPassword': newPassword,
      },
    );
  }

  // --- Authorized Signatory Signature ---
  Future<List<int>> fetchSignatureBytes() {
    return _apiClient.fetchBinaryBytes(
      '/api/public/signature?v=${DateTime.now().millisecondsSinceEpoch}',
    );
  }

  Future<void> uploadSignature(File file) async {
    await _apiClient.uploadMultipartFiles(
      '/api/admin/settings/signature',
      fields: const {},
      files: [file],
      fileFieldName: 'file',
    );
  }

  // --- Super-Admin-Only Permanent Delete ---
  Future<void> deleteRecord({
    required String entity,
    required String id,
  }) async {
    await _apiClient.delete(
      '/api/admin/records?entity=${Uri.encodeComponent(entity)}&id=${Uri.encodeComponent(id)}',
    );
  }

  // --- Website Showcase Clients ---
  Future<String> getBaseUrl() => _apiClient.getBaseUrl();

  Future<List<WebsiteClientItem>> fetchWebsiteClients() async {
    final data = await _apiClient.get('/api/admin/website-clients');
    return ((data['clients'] as List?) ?? const [])
        .map((e) => WebsiteClientItem.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<void> createWebsiteClient({
    required String name,
    String? industry,
    String? websiteUrl,
    int displayOrder = 0,
    bool isVisible = true,
    File? logoFile,
  }) async {
    final fields = <String, String>{
      'name': name,
      'displayOrder': displayOrder.toString(),
      'isVisible': isVisible.toString(),
      'industry': ?industry,
      'websiteUrl': ?websiteUrl,
    };

    if (logoFile != null) {
      await _apiClient.uploadMultipartFiles(
        '/api/admin/website-clients',
        fields: fields,
        files: [logoFile],
        fileFieldName: 'logo',
        method: 'POST',
      );
    } else {
      await _apiClient.post(
        '/api/admin/website-clients',
        body: {
          ...fields,
          'displayOrder': displayOrder,
          'isVisible': isVisible,
        },
      );
    }
  }

  Future<void> updateWebsiteClient({
    required String id,
    String? name,
    String? industry,
    String? websiteUrl,
    int? displayOrder,
    bool? isVisible,
    File? logoFile,
    bool removeLogo = false,
  }) async {
    if (logoFile != null) {
      final fields = <String, String>{
        'name': ?name,
        'industry': ?industry,
        'websiteUrl': ?websiteUrl,
        if (displayOrder != null) 'displayOrder': displayOrder.toString(),
        if (isVisible != null) 'isVisible': isVisible.toString(),
        if (removeLogo) 'removeLogo': 'true',
      };
      await _apiClient.uploadMultipartFiles(
        '/api/admin/website-clients/$id',
        fields: fields,
        files: [logoFile],
        fileFieldName: 'logo',
        method: 'PATCH',
      );
    } else {
      await _apiClient.patch(
        '/api/admin/website-clients/$id',
        body: {
          'name': ?name,
          'industry': ?industry,
          'websiteUrl': ?websiteUrl,
          'displayOrder': ?displayOrder,
          'isVisible': ?isVisible,
          if (removeLogo) 'removeLogo': true,
        },
      );
    }
  }

  Future<void> deleteWebsiteClient(String id) async {
    await _apiClient.delete('/api/admin/website-clients/$id');
  }

  // --- Important Dates & Statutory Compliances ---
  Future<ImportantDatesPayload> fetchImportantDates({String? fy}) async {
    final query = (fy != null && fy.isNotEmpty)
        ? '?fy=${Uri.encodeComponent(fy)}'
        : '';
    final data = await _apiClient.get('/api/admin/important-dates$query');
    return ImportantDatesPayload.fromJson(data);
  }

  Future<ImportantDatesPayload> saveComplianceProfile({
    String? incorporationDate,
    required String companyType,
    required String gstFilingFrequency,
    String? gstRegistrationDate,
    required bool pfEsicApplicable,
    String? fy,
  }) async {
    final data = await _apiClient.put(
      '/api/admin/important-dates',
      body: {
        'incorporationDate': incorporationDate ?? '',
        'companyType': companyType,
        'gstFilingFrequency': gstFilingFrequency,
        'gstRegistrationDate': gstRegistrationDate ?? '',
        'pfEsicApplicable': pfEsicApplicable,
        'fy': ?fy,
      },
    );
    return ImportantDatesPayload.fromJson(data);
  }

  Future<void> updateComplianceStatus({
    String? complianceKey,
    String? customId,
    required String financialYear,
    required String status,
    String? filedDate,
    String? referenceNo,
    String? notes,
  }) async {
    await _apiClient.patch(
      '/api/admin/important-dates/status',
      body: {
        'complianceKey': ?complianceKey,
        'customId': ?customId,
        'financialYear': financialYear,
        'status': status,
        'filedDate': ?filedDate,
        'referenceNo': ?referenceNo,
        'notes': ?notes,
      },
    );
  }

  Future<void> createCustomImportantDate({
    required String title,
    required String category,
    required String dueDate,
    String? portalName,
    String? portalUrl,
    String? instructions,
    String? penaltyNote,
    String recurrence = 'NONE',
  }) async {
    await _apiClient.post(
      '/api/admin/important-dates',
      body: {
        'title': title,
        'category': category,
        'dueDate': dueDate,
        'portalName': ?portalName,
        'portalUrl': ?portalUrl,
        'instructions': ?instructions,
        'penaltyNote': ?penaltyNote,
        'recurrence': recurrence,
      },
    );
  }

  Future<void> updateCustomImportantDate({
    required String id,
    required String title,
    required String category,
    required String dueDate,
    String? portalName,
    String? portalUrl,
    String? instructions,
    String? penaltyNote,
    String recurrence = 'NONE',
  }) async {
    await _apiClient.patch(
      '/api/admin/important-dates/$id',
      body: {
        'title': title,
        'category': category,
        'dueDate': dueDate,
        'portalName': portalName ?? '',
        'portalUrl': portalUrl ?? '',
        'instructions': instructions ?? '',
        'penaltyNote': penaltyNote ?? '',
        'recurrence': recurrence,
      },
    );
  }

  Future<void> deleteCustomImportantDate(String id) async {
    await _apiClient.delete('/api/admin/important-dates/$id');
  }

  // --- Terms & Conditions Templates ---
  Future<List<TermsTemplateItem>> fetchTermsTemplates() async {
    final data = await _apiClient.get('/api/admin/terms');
    return ((data['templates'] as List?) ?? const [])
        .map((e) => TermsTemplateItem.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<void> createTermsTemplate({
    required String title,
    required String category,
    required String content,
    bool isDefault = false,
  }) async {
    await _apiClient.post(
      '/api/admin/terms',
      body: {
        'title': title,
        'category': category,
        'content': content,
        'isDefault': isDefault,
      },
    );
  }

  Future<void> updateTermsTemplate({
    required String id,
    String? title,
    String? category,
    String? content,
    bool? isDefault,
  }) async {
    await _apiClient.patch(
      '/api/admin/terms/$id',
      body: {
        'title': ?title,
        'category': ?category,
        'content': ?content,
        'isDefault': ?isDefault,
      },
    );
  }

  Future<void> deleteTermsTemplate(String id) async {
    await _apiClient.delete('/api/admin/terms/$id');
  }

  // --- Audit Security Logs ---
  Future<List<AuditLogItem>> fetchAuditLogs() async {
    final data = await _apiClient.get('/api/admin/audit');
    return ((data['logs'] as List?) ?? const [])
        .map((e) => AuditLogItem.fromJson(e as Map<String, dynamic>))
        .toList();
  }
}
