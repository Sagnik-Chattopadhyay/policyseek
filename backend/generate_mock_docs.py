import os
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.pdfgen import canvas

class NumberedCanvas(canvas.Canvas):
    """Canvas class to generate 'Page X of Y' page numbers dynamically."""
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_number(num_pages)
            super().showPage()
        super().save()

    def draw_page_number(self, page_count):
        self.saveState()
        self.setFont("Helvetica", 9)
        self.setFillColor(colors.HexColor("#64748b")) # slate-500
        
        # Header
        self.drawString(54, 750, "CONFIDENTIAL - FOR INTERNAL DEMO USE ONLY")
        self.setStrokeColor(colors.HexColor("#e2e8f0"))
        self.setLineWidth(0.5)
        self.line(54, 742, 558, 742)
        
        # Footer
        page_text = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(558, 40, page_text)
        self.drawString(54, 40, "Enterprise Document Q&A System - Mock Data")
        self.line(54, 52, 558, 52)
        
        self.restoreState()

def create_insurance_policy(output_path):
    doc = SimpleDocTemplate(
        output_path,
        pagesize=letter,
        leftMargin=54,
        rightMargin=54,
        topMargin=72,
        bottomMargin=72
    )
    
    styles = getSampleStyleSheet()
    
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=24,
        leading=28,
        textColor=colors.HexColor("#1e1b4b"), # Indigo-950
        spaceAfter=15
    )
    
    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=12,
        leading=16,
        textColor=colors.HexColor("#4f46e5"), # Indigo-600
        spaceAfter=30
    )
    
    h1_style = ParagraphStyle(
        'SectionHeading',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=14,
        leading=18,
        textColor=colors.HexColor("#1e293b"), # Slate-800
        spaceBefore=12,
        spaceAfter=6,
        keepWithNext=True
    )
    
    body_style = ParagraphStyle(
        'BodyTextCustom',
        parent=styles['BodyText'],
        fontName='Helvetica',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor("#334155"), # Slate-700
        spaceAfter=8
    )

    bullet_style = ParagraphStyle(
        'BulletCustom',
        parent=body_style,
        leftIndent=20,
        firstLineIndent=-10,
        spaceAfter=4
    )

    story = []
    
    # Title Page / Header
    story.append(Spacer(1, 20))
    story.append(Paragraph("ACME PREMIUM INDIVIDUAL HEALTH INSURANCE POLICY", title_style))
    story.append(Paragraph("Policy Document Ref: AP-H-2026-V1.2 | Effective Date: January 1, 2026", subtitle_style))
    story.append(Spacer(1, 10))
    
    # Intro
    story.append(Paragraph(
        "This policy document details the agreement between Acme Mutual Assurance Corp. (hereafter referred to as 'the Company') "
        "and the policyholder (hereafter referred to as 'the Insured'). It details the covered benefits, exclusions, "
        "deductibles, and conditions governing the plan. Please read this document carefully and keep it in a safe place.",
        body_style
    ))
    story.append(Spacer(1, 15))
    
    # Section 1
    story.append(Paragraph("Section 1.0: Eligibility & Enrollment Rules", h1_style))
    story.append(Paragraph(
        "<b>1.1 Age Limits:</b> Individuals are eligible for primary enrollment in the Acme Premium plan from age 18 up to age 65. "
        "Dependents may be enrolled up to age 26. Coverage for dependent children expires on the last day of the month in which they reach age 26.",
        body_style
    ))
    story.append(Paragraph(
        "<b>1.2 Pre-Existing Conditions:</b> Pre-existing conditions are fully covered from the first day of active coverage. "
        "No waiting period is applied to pre-existing conditions, provided the applicant has maintained continuous prior coverage for the past 12 months "
        "without a gap exceeding 63 consecutive days.",
        body_style
    ))
    story.append(Paragraph(
        "<b>1.3 Enrollment Window:</b> Standard open enrollment takes place from November 1 to December 15 annually. "
        "Special enrollment windows of 60 days are granted for qualifying life events such as marriage, birth, or loss of other coverage.",
        body_style
    ))
    
    story.append(Spacer(1, 10))
    
    # Section 2
    story.append(Paragraph("Section 2.0: Schedule of Benefits & Deductibles", h1_style))
    story.append(Paragraph(
        "The following table defines the financial obligations and cost-sharing split between the Insured and the Company.",
        body_style
    ))
    
    table_data = [
        ["Benefit Description", "Network Care Cost", "Out-of-Network Care Cost"],
        ["Annual Individual Deductible", "$1,000", "$2,500"],
        ["Annual Family Deductible", "$2,000", "$5,000"],
        ["Out-of-Pocket Maximum (Individual)", "$5,000", "$10,000"],
        ["Coinsurance Split", "80% Company / 20% Insured", "50% Company / 50% Insured"],
        ["Primary Care Visit Copay", "$25 flat copay", "50% coinsurance after deductible"],
        ["Specialist Care Visit Copay", "$50 flat copay", "50% coinsurance after deductible"],
        ["Emergency Room Copay", "$250 copay (waived if admitted)", "$250 copay + 50% coinsurance"]
    ]
    
    t = Table(table_data, colWidths=[200, 150, 150])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#f1f5f9")),
        ('TEXTCOLOR', (0,0), (-1,0), colors.HexColor("#0f172a")),
        ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
        ('BOTTOMPADDING', (0,0), (-1,0), 6),
        ('TOPPADDING', (0,0), (-1,0), 6),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#cbd5e1")),
        ('FONTNAME', (0,1), (-1,-1), 'Helvetica'),
        ('FONTSIZE', (0,0), (-1,-1), 9),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#f8fafc")]),
        ('BOTTOMPADDING', (0,1), (-1,-1), 5),
        ('TOPPADDING', (0,1), (-1,-1), 5),
    ]))
    story.append(t)
    story.append(Spacer(1, 15))
    
    story.append(PageBreak()) # Push remaining to Page 2
    
    # Section 3
    story.append(Paragraph("Section 3.0: Covered Medical Services", h1_style))
    story.append(Paragraph(
        "Subject to the deductibles and coinsurance rates defined in Section 2.0, the Company covers the following services:",
        body_style
    ))
    story.append(Paragraph("&bull; <b>Inpatient Hospital Stays:</b> Semi-private room, operating room fees, general nursing, and drugs administered during the stay. Requires prior authorization except for emergencies.", bullet_style))
    story.append(Paragraph("&bull; <b>Outpatient Services:</b> Consultations, diagnostic laboratory tests, and X-ray services performed in a licensed outpatient clinic.", bullet_style))
    story.append(Paragraph("&bull; <b>Prescription Drugs:</b> Tier 1 generic drugs are covered with a $10 copay. Tier 2 brand-name drugs have a $35 copay. Tier 3 specialty drugs require 30% coinsurance and prior authorization.", bullet_style))
    story.append(Paragraph("&bull; <b>Preventive Care:</b> Annual wellness checkups, routine immunizations (including flu, tetanus, MMR), and screening mammograms are covered at 100% (copay and deductible waived) when received in-network.", bullet_style))
    
    story.append(Spacer(1, 10))
    
    # Section 4
    story.append(Paragraph("Section 4.0: Exclusions & Non-Covered Treatments", h1_style))
    story.append(Paragraph(
        "No benefits will be paid for the following services, treatments, or supplies under any circumstances:",
        body_style
    ))
    story.append(Paragraph("<b>4.1 Cosmetic Procedures:</b> Treatments, surgeries, or drugs primarily intended to alter physical appearance (e.g., rhinoplasty, botox, liposuction) are excluded, unless required to reconstruct a breast after a mastectomy or to correct a congenital defect that impairs function.", body_style))
    story.append(Paragraph("<b>4.2 Dental and Vision Care:</b> Routine dental exams, cleanings, extractions, crowns, and standard eyeglasses or contact lenses are excluded. (Note: Injury to sound natural teeth due to an accident is covered under Section 3.0).", body_style))
    story.append(Paragraph("<b>4.3 Experimental Treatments:</b> Any medical procedures, devices, or drug therapies that are not approved by the Food and Drug Administration (FDA) or are deemed experimental or investigational by standard medical boards are strictly excluded.", body_style))
    
    story.append(Spacer(1, 10))
    
    # Section 5
    story.append(Paragraph("Section 5.0: Claims Processing and Appeals", h1_style))
    story.append(Paragraph(
        "<b>5.1 Claims Submission Window:</b> All claims for reimbursement must be submitted within ninety (90) calendar days of the date of treatment. "
        "Claims submitted after this 90-day window will be rejected unless the claimant can prove mental or physical incapacity during that time.",
        body_style
    ))
    story.append(Paragraph(
        "<b>5.2 Appeals Process:</b> In the event of a claim denial, the Insured has sixty (60) calendar days from the date of the written denial notice to file a formal appeal. "
        "Appeals must be submitted in writing to the Acme Claims Appeals Committee, detailed with supporting medical records.",
        body_style
    ))
    
    story.append(Spacer(1, 10))
    
    # Section 6
    story.append(Paragraph("Section 6.0: Grace Period & Termination Rules", h1_style))
    story.append(Paragraph(
        "<b>6.1 Monthly Grace Period:</b> A grace period of thirty-one (31) calendar days is allowed for the payment of each monthly premium due after the first premium. "
        "During this grace period, policy coverage remains active. If the premium is not received in full by the 31st day, coverage is terminated retroactively to the original due date.",
        body_style
    ))
    story.append(Paragraph(
        "<b>6.2 Reinstatement:</b> If a policy is terminated for non-payment, reinstatement is permitted within 90 days of termination. "
        "The policyholder must pay all outstanding premiums and a reinstatement fee of $75. Acme reserves the right to request proof of good health before reinstatement.",
        body_style
    ))
    
    doc.build(story, canvasmaker=NumberedCanvas)

def create_banking_terms(output_path):
    doc = SimpleDocTemplate(
        output_path,
        pagesize=letter,
        leftMargin=54,
        rightMargin=54,
        topMargin=72,
        bottomMargin=72
    )
    
    styles = getSampleStyleSheet()
    
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=22,
        leading=26,
        textColor=colors.HexColor("#0f172a"), # Slate-900
        spaceAfter=15
    )
    
    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=11,
        leading=15,
        textColor=colors.HexColor("#0284c7"), # Sky-600
        spaceAfter=30
    )
    
    h1_style = ParagraphStyle(
        'SectionHeading',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=13,
        leading=17,
        textColor=colors.HexColor("#1e293b"), # Slate-800
        spaceBefore=12,
        spaceAfter=6,
        keepWithNext=True
    )
    
    body_style = ParagraphStyle(
        'BodyTextCustom',
        parent=styles['BodyText'],
        fontName='Helvetica',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor("#334155"), # Slate-700
        spaceAfter=8
    )

    story = []
    
    # Title
    story.append(Spacer(1, 20))
    story.append(Paragraph("APEX BANK HIGH-YIELD SAVINGS ACCOUNT TERMS & CONDITIONS", title_style))
    story.append(Paragraph("Account Terms Code: AB-HYS-2026 | Effective Date: April 1, 2026", subtitle_style))
    story.append(Spacer(1, 10))
    
    # Intro
    story.append(Paragraph(
        "This Disclosure Statement contains the rules, regulations, fees, and interest rate parameters governing the High-Yield Savings Account (HYSA) "
        "provided by Apex Banking Corp. (referred to as 'the Bank'). By opening or maintaining this account, the Depositor agrees to abide by these Terms.",
        body_style
    ))
    story.append(Spacer(1, 15))
    
    # Section 1
    story.append(Paragraph("Section 1.1: Account Opening & Minimum Balances", h1_style))
    story.append(Paragraph(
        "<b>1.1.1 Minimum Opening Deposit:</b> A minimum deposit of $100.00 is required to open a High-Yield Savings Account.",
        body_style
    ))
    story.append(Paragraph(
        "<b>1.1.2 Monthly Maintenance Fee:</b> A monthly maintenance fee of $15.00 applies to the account. This fee is waived if the "
        "daily balance of the account does not fall below $2,500.00 at any point during the statement cycle.",
        body_style
    ))
    story.append(Paragraph(
        "<b>1.1.3 Fee Exclusion for Students:</b> The monthly maintenance fee is waived for primary account holders under the age of 24 who are "
        "actively enrolled in a high school, university, or vocational program, upon submission of proof of enrollment.",
        body_style
    ))
    
    story.append(Spacer(1, 10))
    
    # Section 2
    story.append(Paragraph("Section 2.1: Interest Rates & APY Structures", h1_style))
    story.append(Paragraph(
        "<b>2.1.1 APY Calculations:</b> The Annual Percentage Yield (APY) is variable and subject to change at any time without notice. "
        "Interest is calculated using the daily balance method, which applies a daily periodic rate to the principal balance in the account each day.",
        body_style
    ))
    story.append(Paragraph(
        "<b>2.1.2 Compounding and Crediting:</b> Interest on the High-Yield Savings Account is compounded daily and credited to the account monthly "
        "on the last business day of the statement cycle. If the account is closed prior to the last business day of the month, accrued but unpaid interest "
        "for that cycle is forfeited.",
        body_style
    ))
    
    story.append(PageBreak()) # Push remaining to Page 2
    
    # Section 3
    story.append(Paragraph("Section 3.1: Transaction and Withdrawal Limits", h1_style))
    story.append(Paragraph(
        "<b>3.1.1 Monthly Limits:</b> In accordance with federal guidelines, the depositor is permitted a maximum of six (6) outgoing transfers "
        "or withdrawals per statement cycle. Outgoing transfers include online banking transfers, wire transfers, telephone transfers, and check withdrawals.",
        body_style
    ))
    story.append(Paragraph(
        "<b>3.1.2 Excess Activity Fee:</b> An Excess Activity Fee of $15.00 will be charged for each transaction that exceeds the limit of six (6) per cycle. "
        "Repeated violations of these transaction limits may result in the Bank converting the High-Yield Savings Account into a standard, non-interest-bearing checking account.",
        body_style
    ))
    
    story.append(Spacer(1, 10))
    
    # Section 4
    story.append(Paragraph("Section 4.1: Fees and Service Charges", h1_style))
    story.append(Paragraph(
        "The following fees are assessed against the balance of the High-Yield Savings Account as incurred:",
        body_style
    ))
    
    fee_data = [
        ["Service Description", "Fee Amount"],
        ["Incoming Domestic Wire Transfer", "$15.00 per transfer"],
        ["Outgoing Domestic Wire Transfer", "$25.00 per transfer"],
        ["International Wire Transfer (In or Out)", "$45.00 per transfer"],
        ["Official Bank Check / Cashier's Check", "$10.00 per check"],
        ["Returned Item / Insufficient Funds Fee", "$35.00 per item"],
        ["Paper Statement Fee (electronic statements are free)", "$3.00 per month"],
        ["Stop Payment Request", "$30.00 per request"]
    ]
    
    t = Table(fee_data, colWidths=[300, 200])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#f1f5f9")),
        ('TEXTCOLOR', (0,0), (-1,0), colors.HexColor("#0f172a")),
        ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
        ('BOTTOMPADDING', (0,0), (-1,0), 6),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#cbd5e1")),
        ('FONTNAME', (0,1), (-1,-1), 'Helvetica'),
        ('FONTSIZE', (0,0), (-1,-1), 9),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#f8fafc")]),
        ('BOTTOMPADDING', (0,1), (-1,-1), 5),
    ]))
    story.append(t)
    story.append(Spacer(1, 15))
    
    # Section 5
    story.append(Paragraph("Section 5.1: Account Closure Rules", h1_style))
    story.append(Paragraph(
        "<b>5.1.1 Notification Requirement:</b> To close a High-Yield Savings Account, the Depositor must provide at least ten (10) business days "
        "prior notice in writing or via secure online banking portal message.",
        body_style
    ))
    story.append(Paragraph(
        "<b>5.1.2 Early Closure Fee:</b> If the account is closed within ninety (90) calendar days of the initial opening date, an Early Closure Fee "
        "of $25.00 will be charged. This fee will be deducted from the remaining balance before the final payout check is issued.",
        body_style
    ))
    
    story.append(Spacer(1, 10))
    
    # Section 6
    story.append(Paragraph("Section 6.1: Electronic Fund Transfers (EFT) Liability", h1_style))
    story.append(Paragraph(
        "<b>6.1.1 Error Reporting:</b> The depositor must notify the Bank in writing of any unauthorized electronic transactions, errors, or discrepancy "
        "on their monthly statement within sixty (60) calendar days of the date the statement was first made available.",
        body_style
    ))
    story.append(Paragraph(
        "<b>6.1.2 Limit of Liability:</b> If the depositor reports unauthorized transfers within two (2) business days of learning of the loss, "
        "the depositor's liability is capped at $50.00. If the depositor fails to notify the Bank within two (2) business days but reports the loss within "
        "60 days, liability may scale up to a maximum of $500.00.",
        body_style
    ))
    
    doc.build(story, canvasmaker=NumberedCanvas)

if __name__ == "__main__":
    docs_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "documents")
    os.makedirs(docs_dir, exist_ok=True)
    
    create_insurance_policy(os.path.join(docs_dir, "Acme_Premium_Insurance_Policy.pdf"))
    print("Generated Acme_Premium_Insurance_Policy.pdf successfully!")
    
    create_banking_terms(os.path.join(docs_dir, "Apex_Bank_Savings_Terms.pdf"))
    print("Generated Apex_Bank_Savings_Terms.pdf successfully!")
