import 'package:material_ui/material_ui.dart';
import 'package:share_plus/share_plus.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../../domain/models/auth_user.dart';
import '../../../../domain/models/crm_models.dart';
import '../../../core/theme/apple_theme.dart';
import '../../../core/widgets/apple_card.dart';
import '../../../core/widgets/empty_state.dart';
import '../view_models/billing_view_model.dart';
import 'billing_forms.dart';

class BillingScreen extends StatefulWidget {
  const BillingScreen({
    super.key,
    required this.viewModel,
    required this.user,
    this.tabNotifier,
  });

  final BillingViewModel viewModel;
  final AuthUser user;
  final ValueNotifier<int>? tabNotifier;

  @override
  State<BillingScreen> createState() => _BillingScreenState();
}

class _BillingScreenState extends State<BillingScreen> {
  int _tab = 0; // 0: Invoices, 1: Quotes, 2: Clients
  String _invoiceFilter = 'ALL'; // ALL, PI, TAX, UNPAID
  final _searchCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    if (widget.tabNotifier != null) {
      _tab = widget.tabNotifier!.value;
      widget.tabNotifier!.addListener(_onExternalTabChange);
    } else if (!widget.user.canManageInvoices && !widget.user.canViewFinances) {
      _tab = widget.user.canCreateQuotation ? 1 : 2;
    }
    widget.viewModel.loadAll();
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    widget.tabNotifier?.removeListener(_onExternalTabChange);
    super.dispose();
  }

  void _onExternalTabChange() {
    final target = widget.tabNotifier?.value ?? 0;
    if (mounted && _tab != target) {
      setState(() => _tab = target);
    }
    widget.viewModel.loadAll();
  }

  Future<void> _openPortalUrl(String url) async {
    final uri = Uri.tryParse(url);
    if (uri == null) return;
    final launched = await launchUrl(
      uri,
      mode: LaunchMode.externalApplication,
    );
    if (!launched && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Could not open document link.')),
      );
    }
  }

  Future<void> _openCreateDocument({
    required bool isInvoice,
    String initialInvoiceType = 'TAX_INVOICE',
  }) async {
    final created = await Navigator.of(context).push<bool>(
      MaterialPageRoute<bool>(
        builder: (_) => CreateBillingDocumentScreen(
          viewModel: widget.viewModel,
          isInvoice: isInvoice,
          initialInvoiceType: initialInvoiceType,
        ),
      ),
    );
    if (created == true) {
      await widget.viewModel.loadAll();
      if (mounted) {
        setState(() => _tab = isInvoice ? 0 : 1);
      }
    }
  }

  Future<void> _showNewInvoiceChooser() async {
    if (_invoiceFilter == 'PI') {
      await _openCreateDocument(
        isInvoice: true,
        initialInvoiceType: 'PROFORMA_INVOICE',
      );
      return;
    }
    await showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => Padding(
        padding: const EdgeInsets.fromLTRB(20, 16, 20, 28),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Center(
              child: Container(
                width: 40,
                height: 4,
                decoration: BoxDecoration(
                  color: AppleColors.border,
                  borderRadius: BorderRadius.circular(99),
                ),
              ),
            ),
            const SizedBox(height: 14),
            const Text(
              'Create Document',
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 12),
            ListTile(
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(14),
                side: const BorderSide(color: AppleColors.border),
              ),
              leading: Container(
                padding: const EdgeInsets.all(9),
                decoration: BoxDecoration(
                  color: AppleColors.amberSoft,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Icon(
                  Icons.assignment_outlined,
                  color: AppleColors.amber,
                ),
              ),
              title: const Text(
                'Proforma Invoice (PI)',
                style: TextStyle(fontWeight: FontWeight.w700, fontSize: 14.5),
              ),
              subtitle: const Text(
                'Advance invoice — upgrade to Tax Invoice later in 1 tap',
                style: TextStyle(fontSize: 12),
              ),
              onTap: () {
                Navigator.pop(ctx);
                _openCreateDocument(
                  isInvoice: true,
                  initialInvoiceType: 'PROFORMA_INVOICE',
                );
              },
            ),
            const SizedBox(height: 10),
            ListTile(
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(14),
                side: const BorderSide(color: AppleColors.border),
              ),
              leading: Container(
                padding: const EdgeInsets.all(9),
                decoration: BoxDecoration(
                  color: AppleColors.blueSoft,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Icon(
                  Icons.receipt_long_rounded,
                  color: AppleColors.blue,
                ),
              ),
              title: const Text(
                'GST Tax Invoice',
                style: TextStyle(fontWeight: FontWeight.w700, fontSize: 14.5),
              ),
              subtitle: const Text(
                'Official GST invoice with Dynamic UPI QR',
                style: TextStyle(fontSize: 12),
              ),
              onTap: () {
                Navigator.pop(ctx);
                _openCreateDocument(
                  isInvoice: true,
                  initialInvoiceType: 'TAX_INVOICE',
                );
              },
            ),
          ],
        ),
      ),
    );
  }

  Widget? _buildFab() {
    if (_tab == 0 && widget.user.canManageInvoices) {
      return FloatingActionButton.extended(
        onPressed: _showNewInvoiceChooser,
        backgroundColor: AppleColors.blue,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.add_rounded),
        label: Text(_invoiceFilter == 'PI' ? 'New Proforma' : 'New Invoice'),
      );
    }
    if (_tab == 1 && widget.user.canCreateQuotation) {
      return FloatingActionButton.extended(
        onPressed: () => _openCreateDocument(isInvoice: false),
        backgroundColor: AppleColors.blue,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.add_rounded),
        label: const Text('New Quote'),
      );
    }
    if (_tab == 2 && widget.user.canCreateClient) {
      return FloatingActionButton.extended(
        onPressed: () => showCreateClientSheet(context, widget.viewModel),
        backgroundColor: AppleColors.blue,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.person_add_alt_1_rounded),
        label: const Text('Add Client'),
      );
    }
    return null;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Billing & Clients'),
        actions: [
          IconButton(
            onPressed: widget.viewModel.loadAll,
            icon: const Icon(Icons.refresh_rounded),
          ),
        ],
      ),
      floatingActionButton: _buildFab(),
      body: ListenableBuilder(
        listenable: widget.viewModel,
        builder: (context, _) {
          return Column(
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 10, 16, 8),
                child: SizedBox(
                  width: double.infinity,
                  child: SegmentedButton<int>(
                    showSelectedIcon: false,
                    segments: [
                      ButtonSegment(
                        value: 0,
                        label: Text(
                          'Invoices (${widget.viewModel.invoices.length})',
                          style: const TextStyle(fontSize: 12),
                        ),
                      ),
                      ButtonSegment(
                        value: 1,
                        label: Text(
                          'Quotes (${widget.viewModel.quotations.length})',
                          style: const TextStyle(fontSize: 12),
                        ),
                      ),
                      ButtonSegment(
                        value: 2,
                        label: Text(
                          'Clients (${widget.viewModel.clients.length})',
                          style: const TextStyle(fontSize: 12),
                        ),
                      ),
                    ],
                    selected: {_tab},
                    onSelectionChanged: (s) {
                      setState(() => _tab = s.first);
                      widget.tabNotifier?.value = s.first;
                    },
                  ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 0, 16, 8),
                child: TextField(
                  controller: _searchCtrl,
                  onChanged: (_) => setState(() {}),
                  decoration: InputDecoration(
                    hintText: _tab == 0
                        ? 'Search invoice #, client or item...'
                        : _tab == 1
                            ? 'Search quote #, client or item...'
                            : 'Search client name, phone or GSTIN...',
                    prefixIcon: const Icon(Icons.search_rounded, size: 19),
                    isDense: true,
                    suffixIcon: _searchCtrl.text.isNotEmpty
                        ? IconButton(
                            icon: const Icon(Icons.close_rounded, size: 18),
                            onPressed: () {
                              _searchCtrl.clear();
                              setState(() {});
                            },
                          )
                        : null,
                  ),
                ),
              ),
              if (_tab == 0)
                SizedBox(
                  height: 38,
                  child: ListView(
                    scrollDirection: Axis.horizontal,
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    children: [
                      for (final chip in [
                        ('ALL', 'All (${widget.viewModel.invoices.length})'),
                        (
                          'PI',
                          'Proforma / PI (${widget.viewModel.invoices.where((i) => i.type.toUpperCase() == 'PROFORMA_INVOICE').length})',
                        ),
                        (
                          'TAX',
                          'Tax (${widget.viewModel.invoices.where((i) => i.type.toUpperCase() != 'PROFORMA_INVOICE').length})',
                        ),
                        (
                          'UNPAID',
                          'Unpaid (${widget.viewModel.invoices.where((i) => i.paymentStatus.toUpperCase() != 'PAID').length})',
                        ),
                      ])
                        Padding(
                          padding: const EdgeInsets.only(right: 8),
                          child: ChoiceChip(
                            label: Text(chip.$2),
                            selected: _invoiceFilter == chip.$1,
                            onSelected: (_) =>
                                setState(() => _invoiceFilter = chip.$1),
                            selectedColor: AppleColors.inkPrimary,
                            labelStyle: TextStyle(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w600,
                              color: _invoiceFilter == chip.$1
                                  ? Colors.white
                                  : AppleColors.inkPrimary,
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
              Expanded(
                child: widget.viewModel.isLoading &&
                        widget.viewModel.invoices.isEmpty &&
                        widget.viewModel.clients.isEmpty
                    ? const Center(child: CircularProgressIndicator())
                    : RefreshIndicator(
                        onRefresh: widget.viewModel.loadAll,
                        child: _tab == 0
                            ? _buildInvoices()
                            : _tab == 1
                                ? _buildQuotes()
                                : _buildClients(),
                      ),
              ),
            ],
          );
        },
      ),
    );
  }

  Future<void> _showConvertProformaSheet(InvoiceItem inv) async {
    DateTime selectedDate = DateTime.now();
    bool converting = false;

    String isoDate(DateTime d) =>
        '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => Padding(
          padding: EdgeInsets.fromLTRB(
            20,
            16,
            20,
            MediaQuery.of(ctx).viewInsets.bottom + 24,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Center(
                child: Container(
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(
                    color: AppleColors.border,
                    borderRadius: BorderRadius.circular(99),
                  ),
                ),
              ),
              const SizedBox(height: 14),
              const Text(
                'Convert to Tax Invoice',
                style: TextStyle(fontSize: 19, fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 4),
              Text(
                '${inv.invoiceNumber} • ${inv.customerName}',
                style: const TextStyle(
                  fontSize: 12.5,
                  color: AppleColors.inkSecondary,
                ),
              ),
              const SizedBox(height: 14),
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: AppleColors.canvas,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: AppleColors.border),
                ),
                child: Column(
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text(
                          'Invoice Total',
                          style: TextStyle(
                            fontSize: 12,
                            color: AppleColors.inkSecondary,
                          ),
                        ),
                        Text(
                          formatInr(inv.totalAmount),
                          style: const TextStyle(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text(
                          'Advance Already Paid',
                          style: TextStyle(
                            fontSize: 12,
                            color: AppleColors.inkSecondary,
                          ),
                        ),
                        Text(
                          formatInr(inv.amountPaid),
                          style: const TextStyle(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w700,
                            color: AppleColors.green,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              ListTile(
                contentPadding: const EdgeInsets.symmetric(horizontal: 12),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
                  side: const BorderSide(color: AppleColors.border),
                ),
                tileColor: AppleColors.canvas,
                title: const Text(
                  'Tax Invoice Issue Date',
                  style: TextStyle(fontSize: 11.5, color: AppleColors.inkMuted),
                ),
                subtitle: Text(
                  formatShortDate(selectedDate),
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                trailing: const Icon(Icons.calendar_today_rounded, size: 18),
                onTap: () async {
                  final picked = await showDatePicker(
                    context: ctx,
                    initialDate: selectedDate,
                    firstDate: DateTime(2020),
                    lastDate: DateTime(2035),
                  );
                  if (picked != null) {
                    setModalState(() => selectedDate = picked);
                  }
                },
              ),
              const SizedBox(height: 8),
              const Text(
                'Assigns the next sequential Tax Invoice number (GARVIX/26-27/XXX). All advance payments & portal link carry over automatically.',
                style: TextStyle(fontSize: 11.5, color: AppleColors.inkMuted),
              ),
              const SizedBox(height: 16),
              FilledButton(
                onPressed: converting
                    ? null
                    : () async {
                        setModalState(() => converting = true);
                        try {
                          final newNo = await widget.viewModel
                              .convertProformaToTaxInvoice(
                            invoiceId: inv.id,
                            invoiceDate: isoDate(selectedDate),
                          );
                          if (ctx.mounted) Navigator.pop(ctx);
                          if (mounted) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              SnackBar(
                                content: Text(
                                  'Converted to Tax Invoice $newNo!',
                                ),
                              ),
                            );
                          }
                        } catch (e) {
                          setModalState(() => converting = false);
                          if (mounted) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              SnackBar(content: Text(e.toString())),
                            );
                          }
                        }
                      },
                child: converting
                    ? const SizedBox(
                        height: 18,
                        width: 18,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          color: Colors.white,
                        ),
                      )
                    : const Text('Convert to Official Tax Invoice'),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildLineItemsPreview(List<BillingLineItemPreview> lineItems) {
    if (lineItems.isEmpty) return const SizedBox.shrink();
    final visible = lineItems.take(3).toList();
    final extraCount = lineItems.length - visible.length;

    return Container(
      width: double.infinity,
      margin: const EdgeInsets.only(top: 9),
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
      decoration: BoxDecoration(
        color: AppleColors.canvas,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: AppleColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          for (var i = 0; i < visible.length; i++) ...[
            if (i > 0) const SizedBox(height: 4),
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Padding(
                  padding: EdgeInsets.only(top: 1),
                  child: Icon(
                    Icons.subdirectory_arrow_right_rounded,
                    size: 13,
                    color: AppleColors.inkMuted,
                  ),
                ),
                const SizedBox(width: 4),
                Expanded(
                  child: Text(
                    visible[i].quantity != 1
                        ? '${visible[i].description} (×${visible[i].quantity == visible[i].quantity.roundToDouble() ? visible[i].quantity.toInt() : visible[i].quantity})'
                        : visible[i].description,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w500,
                      color: AppleColors.inkPrimary,
                      height: 1.25,
                    ),
                  ),
                ),
                if (visible[i].totalAmount > 0) ...[
                  const SizedBox(width: 8),
                  Text(
                    formatInr(visible[i].totalAmount),
                    style: const TextStyle(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w600,
                      color: AppleColors.inkSecondary,
                    ),
                  ),
                ],
              ],
            ),
          ],
          if (extraCount > 0) ...[
            const SizedBox(height: 4),
            Padding(
              padding: const EdgeInsets.only(left: 17),
              child: Text(
                '+$extraCount more ${extraCount == 1 ? 'item' : 'items'}',
                style: const TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w600,
                  color: AppleColors.blue,
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildInvoices() {
    if (!widget.user.canManageInvoices && !widget.user.canViewFinances) {
      return const AppleEmptyState(
        icon: Icons.lock_outline_rounded,
        title: 'Invoice access restricted',
        subtitle: 'Your role does not include invoice permissions.',
      );
    }

    final q = _searchCtrl.text.trim().toLowerCase();
    final rawItems = widget.viewModel.invoices;
    final items = rawItems.where((inv) {
      final isPi = inv.type.toUpperCase() == 'PROFORMA_INVOICE';
      if (_invoiceFilter == 'PI' && !isPi) return false;
      if (_invoiceFilter == 'TAX' && isPi) return false;
      if (_invoiceFilter == 'UNPAID' &&
          inv.paymentStatus.toUpperCase() == 'PAID') {
        return false;
      }
      if (q.isNotEmpty) {
        final itemsText = inv.items.map((it) => it.description).join(' ');
        final hay =
            '${inv.invoiceNumber} ${inv.customerName} ${inv.customerPhone} $itemsText'
                .toLowerCase();
        if (!hay.contains(q)) return false;
      }
      return true;
    }).toList();
    if (rawItems.isEmpty && widget.viewModel.invoicesError != null) {
      return AppleEmptyState(
        icon: Icons.error_outline_rounded,
        title: 'Could not load invoices',
        subtitle: widget.viewModel.invoicesError!,
        actionLabel: 'Retry',
        onAction: widget.viewModel.loadAll,
      );
    }
    if (items.isEmpty) {
      return AppleEmptyState(
        icon: Icons.receipt_long_outlined,
        title: rawItems.isEmpty ? 'No invoices yet' : 'No matching invoices',
        subtitle: rawItems.isEmpty
            ? 'Issue GST Tax Invoices or Proforma Invoices right from mobile.'
            : 'Try clearing search or switching the Proforma/Tax filter.',
        actionLabel: widget.user.canManageInvoices ? 'Create Invoice' : null,
        onAction: widget.user.canManageInvoices
            ? _showNewInvoiceChooser
            : null,
      );
    }

    return ListView.separated(
      padding: const EdgeInsets.fromLTRB(16, 6, 16, 92),
      itemCount: items.length,
      separatorBuilder: (_, _) => const SizedBox(height: 10),
      itemBuilder: (context, index) {
        final inv = items[index];
        final isPaid = inv.paymentStatus.toUpperCase() == 'PAID';
        final isProforma = inv.type.toUpperCase() == 'PROFORMA_INVOICE';
        return AppleCard(
          padding: const EdgeInsets.all(15),
          onTap: () => _openPortalUrl(inv.portalUrl),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      inv.customerName,
                      style: const TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  AppleBadge(
                    label: isProforma ? 'PROFORMA' : 'TAX',
                    background: isProforma
                        ? AppleColors.amberSoft
                        : AppleColors.blueSoft,
                    foreground:
                        isProforma ? AppleColors.amber : AppleColors.blue,
                  ),
                  const SizedBox(width: 6),
                  AppleBadge(
                    label: inv.paymentStatus,
                    background:
                        isPaid ? AppleColors.greenSoft : AppleColors.amberSoft,
                    foreground: isPaid ? AppleColors.green : AppleColors.amber,
                  ),
                ],
              ),
              const SizedBox(height: 4),
              Text(
                '${inv.invoiceNumber} • ${formatShortDate(inv.createdAt)}',
                style:
                    const TextStyle(fontSize: 12, color: AppleColors.inkMuted),
              ),
              _buildLineItemsPreview(inv.items),
              const SizedBox(height: 10),
              Row(
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Total',
                        style: TextStyle(
                          fontSize: 11,
                          color: AppleColors.inkMuted,
                        ),
                      ),
                      Text(
                        formatInr(inv.totalAmount),
                        style: const TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(width: 22),
                  if (inv.balanceDue > 0)
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Due',
                          style: TextStyle(
                            fontSize: 11,
                            color: AppleColors.inkMuted,
                          ),
                        ),
                        Text(
                          formatInr(inv.balanceDue),
                          style: const TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w700,
                            color: AppleColors.red,
                          ),
                        ),
                      ],
                    ),
                ],
              ),
              const SizedBox(height: 12),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  if (isProforma && widget.user.canManageInvoices)
                    FilledButton.icon(
                      style: FilledButton.styleFrom(
                        backgroundColor: AppleColors.amber,
                        padding: const EdgeInsets.symmetric(
                          horizontal: 14,
                          vertical: 9,
                        ),
                      ),
                      onPressed: () => _showConvertProformaSheet(inv),
                      icon: const Icon(Icons.swap_horiz_rounded, size: 16),
                      label: const Text('Convert to Tax'),
                    ),
                  if (!isPaid && widget.user.canManageInvoices)
                    FilledButton.icon(
                      style: FilledButton.styleFrom(
                        backgroundColor: AppleColors.green,
                        padding: const EdgeInsets.symmetric(
                          horizontal: 14,
                          vertical: 9,
                        ),
                      ),
                      onPressed: () => showRecordPaymentSheet(
                        context,
                        widget.viewModel,
                        inv,
                      ),
                      icon: const Icon(Icons.payments_outlined, size: 16),
                      label: const Text('Record Payment'),
                    ),
                  OutlinedButton.icon(
                    onPressed: () => _openPortalUrl(inv.portalUrl),
                    icon: const Icon(Icons.open_in_new_rounded, size: 15),
                    label: const Text('View'),
                  ),
                  FilledButton.tonalIcon(
                    onPressed: () {
                      final docType = isProforma ? 'Proforma Invoice' : 'Tax Invoice';
                      SharePlus.instance.share(
                        ShareParams(
                          text:
                              'GARVIX $docType ${inv.invoiceNumber} — ${formatInr(inv.totalAmount)}\nView & Pay via UPI: ${inv.portalUrl}',
                        ),
                      );
                    },
                    icon: const Icon(Icons.ios_share_rounded, size: 16),
                    label: const Text('Share'),
                  ),
                  if (widget.user.isFullAdmin)
                    OutlinedButton.icon(
                      style: OutlinedButton.styleFrom(
                        foregroundColor: AppleColors.red,
                        side: const BorderSide(color: Color(0x33BE123C)),
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 9,
                        ),
                      ),
                      onPressed: () => confirmSuperAdminDelete(
                        context,
                        label: 'invoice ${inv.invoiceNumber}',
                        onDelete: () => widget.viewModel.deleteRecord(
                          entity: 'invoice',
                          id: inv.id,
                        ),
                      ),
                      icon: const Icon(Icons.delete_outline_rounded, size: 16),
                      label: const Text('Delete'),
                    ),
                ],
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildQuotes() {
    if (!widget.user.canCreateQuotation &&
        !widget.user.canManageInvoices &&
        !widget.user.canViewFinances) {
      return const AppleEmptyState(
        icon: Icons.lock_outline_rounded,
        title: 'Quotation access restricted',
        subtitle: 'Your role does not include quotation permissions.',
      );
    }

    final q = _searchCtrl.text.trim().toLowerCase();
    final rawItems = widget.viewModel.quotations;
    final items = rawItems.where((qt) {
      if (q.isEmpty) return true;
      final itemsText = qt.items.map((it) => it.description).join(' ');
      return '${qt.quoteNumber} ${qt.customerName} ${qt.status} $itemsText'
          .toLowerCase()
          .contains(q);
    }).toList();
    if (rawItems.isEmpty && widget.viewModel.quotationsError != null) {
      return AppleEmptyState(
        icon: Icons.error_outline_rounded,
        title: 'Could not load quotations',
        subtitle: widget.viewModel.quotationsError!,
        actionLabel: 'Retry',
        onAction: widget.viewModel.loadAll,
      );
    }
    if (items.isEmpty) {
      return AppleEmptyState(
        icon: Icons.description_outlined,
        title: rawItems.isEmpty ? 'No quotations yet' : 'No matching quotations',
        subtitle: rawItems.isEmpty
            ? 'Create professional proposals with automatic Haryana/IGST calculation.'
            : 'Try another client name or quote number.',
        actionLabel:
            widget.user.canCreateQuotation ? 'Create Quotation' : null,
        onAction: widget.user.canCreateQuotation
            ? () => _openCreateDocument(isInvoice: false)
            : null,
      );
    }

    return ListView.separated(
      padding: const EdgeInsets.fromLTRB(16, 6, 16, 92),
      itemCount: items.length,
      separatorBuilder: (_, _) => const SizedBox(height: 10),
      itemBuilder: (context, index) {
        final q = items[index];
        final isConverted = q.status.toUpperCase() == 'CONVERTED';
        return AppleCard(
          padding: const EdgeInsets.all(15),
          onTap: () => _openPortalUrl(q.portalUrl),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      q.customerName,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  AppleBadge(
                    label: q.status,
                    background: isConverted
                        ? AppleColors.greenSoft
                        : AppleColors.blueSoft,
                    foreground:
                        isConverted ? AppleColors.green : AppleColors.blue,
                  ),
                ],
              ),
              const SizedBox(height: 4),
              Text(
                '${q.quoteNumber} • ${formatInr(q.totalAmount)} • ${formatShortDate(q.createdAt)}',
                style: const TextStyle(
                  fontSize: 12.5,
                  color: AppleColors.inkSecondary,
                ),
              ),
              _buildLineItemsPreview(q.items),
              const SizedBox(height: 12),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  if (!isConverted && widget.user.canManageInvoices)
                    FilledButton.icon(
                      style: FilledButton.styleFrom(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 14,
                          vertical: 9,
                        ),
                      ),
                      onPressed: widget.viewModel.isMutating
                          ? null
                          : () async {
                              try {
                                await widget.viewModel.convertQuotation(q.id);
                                if (context.mounted) {
                                  ScaffoldMessenger.of(context).showSnackBar(
                                    const SnackBar(
                                      content: Text(
                                        'Converted to Tax Invoice with UPI QR!',
                                      ),
                                    ),
                                  );
                                  setState(() => _tab = 0);
                                }
                              } catch (e) {
                                if (context.mounted) {
                                  ScaffoldMessenger.of(context).showSnackBar(
                                    SnackBar(content: Text(e.toString())),
                                  );
                                }
                              }
                            },
                      icon: const Icon(Icons.swap_horiz_rounded, size: 17),
                      label: const Text('Convert to Invoice'),
                    ),
                  OutlinedButton.icon(
                    onPressed: () => _openPortalUrl(q.portalUrl),
                    icon: const Icon(Icons.open_in_new_rounded, size: 15),
                    label: const Text('View'),
                  ),
                  FilledButton.tonalIcon(
                    onPressed: () {
                      SharePlus.instance.share(
                        ShareParams(
                          text:
                              'GARVIX Quotation ${q.quoteNumber} (${formatInr(q.totalAmount)}): ${q.portalUrl}',
                        ),
                      );
                    },
                    icon: const Icon(Icons.ios_share_rounded, size: 16),
                    label: const Text('Share'),
                  ),
                  if (widget.user.isFullAdmin)
                    OutlinedButton.icon(
                      style: OutlinedButton.styleFrom(
                        foregroundColor: AppleColors.red,
                        side: const BorderSide(color: Color(0x33BE123C)),
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 9,
                        ),
                      ),
                      onPressed: () => confirmSuperAdminDelete(
                        context,
                        label: 'quotation ${q.quoteNumber}',
                        onDelete: () => widget.viewModel.deleteRecord(
                          entity: 'quotation',
                          id: q.id,
                        ),
                      ),
                      icon: const Icon(Icons.delete_outline_rounded, size: 16),
                      label: const Text('Delete'),
                    ),
                ],
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildClients() {
    final q = _searchCtrl.text.trim().toLowerCase();
    final rawItems = widget.viewModel.clients;
    final items = rawItems.where((c) {
      if (q.isEmpty) return true;
      return '${c.companyName} ${c.contactPerson ?? ''} ${c.phone} ${c.gstin ?? ''} ${c.state}'
          .toLowerCase()
          .contains(q);
    }).toList();
    if (items.isEmpty) {
      return AppleEmptyState(
        icon: Icons.business_outlined,
        title: rawItems.isEmpty ? 'No clients yet' : 'No matching clients',
        subtitle: rawItems.isEmpty
            ? 'Add B2B & corporate parties with GSTIN details.'
            : 'Try searching by company name, phone, or GSTIN.',
        actionLabel: widget.user.canCreateClient ? 'Add Client' : null,
        onAction: widget.user.canCreateClient
            ? () => showCreateClientSheet(context, widget.viewModel)
            : null,
      );
    }

    return ListView.separated(
      padding: const EdgeInsets.fromLTRB(16, 6, 16, 92),
      itemCount: items.length,
      separatorBuilder: (_, _) => const SizedBox(height: 10),
      itemBuilder: (context, index) {
        final c = items[index];
        return AppleCard(
          padding: const EdgeInsets.all(15),
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      c.companyName,
                      style: const TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      '${c.state} (${c.stateCode})${c.gstin != null && c.gstin!.isNotEmpty ? " • ${c.gstin}" : ""}',
                      style: const TextStyle(
                        fontSize: 12,
                        color: AppleColors.inkSecondary,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'Billed: ${formatInr(c.totalBilled)} • Due: ${formatInr(c.totalDue)}',
                      style: const TextStyle(
                        fontSize: 12,
                        color: AppleColors.inkMuted,
                      ),
                    ),
                  ],
                ),
              ),
              IconButton(
                icon: const Icon(Icons.call_outlined, color: AppleColors.blue),
                onPressed: () async {
                  final uri = Uri(scheme: 'tel', path: c.phone);
                  if (await canLaunchUrl(uri)) {
                    await launchUrl(uri);
                  }
                },
              ),
              if (widget.user.isFullAdmin)
                IconButton(
                  icon: const Icon(
                    Icons.delete_outline_rounded,
                    color: AppleColors.red,
                  ),
                  tooltip: 'Delete Client (Super Admin)',
                  onPressed: () => confirmSuperAdminDelete(
                    context,
                    label: 'client "${c.companyName}"',
                    onDelete: () => widget.viewModel.deleteRecord(
                      entity: 'client',
                      id: c.id,
                    ),
                  ),
                ),
            ],
          ),
        );
      },
    );
  }
}
