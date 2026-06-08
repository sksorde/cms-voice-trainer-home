import React from 'react';

const colors = {
  primaryBlue: '#005b9f',
  secondaryBlue: '#eef3f8',
  tabActiveBg: '#ffffff',
  tabActiveText: '#000000',
  tabInactiveBg: '#005b9f',
  tabInactiveText: '#ffffff',
  appletHeaderBg: '#dce6f0',
  appletHeaderText: '#003366',
  rowHighlight: '#fff2a8',
  rowEven: '#ffffff',
  rowOdd: '#f4f6f9',
  border: '#c0c0c0',
  text: '#333333',
  link: '#005ea5'
};

const styles = {
  container: {
    fontFamily: '"Arial", sans-serif',
    backgroundColor: '#ffffff',
    color: colors.text,
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    fontSize: '12px'
  },
  globalHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '4px 16px',
    backgroundColor: '#f0f0f0',
    borderBottom: `1px solid ${colors.border}`
  },
  primaryTabs: {
    display: 'flex',
    backgroundColor: colors.primaryBlue,
    padding: '4px 8px 0',
    gap: 4
  },
  tab: (isActive) => ({
    padding: '6px 12px',
    backgroundColor: isActive ? colors.tabActiveBg : colors.tabInactiveBg,
    color: isActive ? colors.tabActiveText : colors.tabInactiveText,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    border: `1px solid ${isActive ? colors.border : 'transparent'}`,
    borderBottom: 'none',
    cursor: 'pointer',
    fontWeight: isActive ? 'bold' : 'normal',
    fontSize: '11px'
  }),
  applet: {
    border: `1px solid ${colors.border}`,
    marginBottom: 8,
    backgroundColor: '#ffffff'
  },
  appletHeader: {
    backgroundColor: colors.appletHeaderBg,
    padding: '6px 10px',
    fontWeight: 'bold',
    color: colors.appletHeaderText,
    borderBottom: `1px solid ${colors.border}`,
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '11px'
  },
  th: {
    backgroundColor: '#f4f6f9',
    borderBottom: `1px solid ${colors.border}`,
    padding: '4px 8px',
    textAlign: 'left',
    fontWeight: 'bold',
    color: colors.text
  },
  td: (isHighlighted) => ({
    padding: '4px 8px',
    borderBottom: `1px solid #e0e0e0`,
    backgroundColor: isHighlighted ? colors.rowHighlight : 'transparent'
  }),
  inputBox: {
    border: `1px solid ${colors.border}`,
    padding: '3px 6px',
    fontSize: '11px',
    width: '100%',
    boxSizing: 'border-box'
  },
  button: {
    backgroundColor: '#f0f0f0',
    border: `1px solid ${colors.border}`,
    padding: '3px 8px',
    borderRadius: 2,
    cursor: 'pointer',
    fontSize: '11px',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4
  }
};

export function SiebelHeader({ caseRef }) {
  return (
    <div>
      <div style={styles.globalHeader}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ fontWeight: 'bold', color: '#000' }}>Child Maintenance Service</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: '11px' }}>
          <span>MCMC Nav Model</span>
          <span>User: Andrew Byrne</span>
          <span>Instructions</span>
        </div>
      </div>
      <div style={{ padding: '4px 12px', backgroundColor: '#eef3f8', borderBottom: `1px solid ${colors.border}`, fontSize: '11px' }}>
        File | Edit | View | Navigate | Query | Tools | Help
      </div>
      <div style={{ padding: '4px 12px', display: 'flex', alignItems: 'center', gap: 16, borderBottom: `1px solid ${colors.border}`, fontSize: '11px', backgroundColor: '#ffffff' }}>
        <span><strong>SR#:</strong> {caseRef}</span>
        <span><strong>Contact:</strong> James Jones</span>
      </div>
    </div>
  );
}

export function SiebelTabs({ activeScreen, onNavigate, highlightTab }) {
  const tabs = [
    { id: 'home', label: 'Home' },
    { id: 'cases', label: 'Cases' },
    { id: 'contacts', label: 'Contacts' },
    { id: 'nrp_screen', label: 'NRP Screen' },
    { id: 'service', label: 'Service' },
    { id: 'work_management', label: 'Work Management' },
  ];

  let activeParent = 'service';
  if (activeScreen === 'case_overview') activeParent = 'contacts';
  if (activeScreen === 'income_details') activeParent = 'nrp_screen';
  if (activeScreen === 'income_action' || activeScreen === 'payment_history' || activeScreen === 'notes_screen') activeParent = 'service';
  
  let highlightParent = null;
  if (highlightTab === 'case_overview') highlightParent = 'contacts';
  if (highlightTab === 'income_details') highlightParent = 'nrp_screen';
  if (highlightTab === 'income_action' || highlightTab === 'payment_history' || highlightTab === 'notes_screen') highlightParent = 'service';

  return (
    <div style={styles.primaryTabs}>
      <style>{`
        @keyframes tabGlowUI { 0%,100%{background:#005b9f} 50%{background:#4da3ff} }
      `}</style>
      {tabs.map(t => {
        const isActive = activeParent === t.id;
        const isHighlighted = highlightParent === t.id && !isActive;
        return (
          <div 
            key={t.id} 
            onClick={() => {
              // Map primary tab clicks back to the default screen for that tab
              if (t.id === 'contacts') onNavigate('case_overview');
              else if (t.id === 'nrp_screen') onNavigate('income_details');
              else if (t.id === 'service') onNavigate('income_action');
            }}
            style={{
              ...styles.tab(isActive),
              animation: isHighlighted ? 'tabGlowUI 1.5s ease infinite' : 'none'
            }}
          >
            {t.label}
          </div>
        );
      })}
    </div>
  );
}

export function HighlightWrapper({ highlighted, children }) {
  return (
    <div style={{ 
      transition: 'all 0.3s', 
      outline: highlighted ? '2px solid #ff9900' : 'none',
      backgroundColor: highlighted ? '#fff9e6' : 'transparent',
      padding: highlighted ? '2px' : '0'
    }}>
      {children}
    </div>
  );
}

function ContactSummaryScreen({ caseData, hl }) {
  return (
    <div style={{ backgroundColor: '#eef2f5', height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', backgroundColor: '#eef2f5', borderBottom: '1px solid #dcdcdc' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ fontSize: 18, fontWeight: 'bold', color: '#1a3b5c', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 20 }}>≡</span> Contact Summary
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, borderLeft: '1px solid #ccc', paddingLeft: 16 }}>
            <div style={{ width: 24, height: 24, borderRadius: '50%', backgroundColor: '#a0b0c0', color: '#fff', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>👤</div>
            <div style={{ fontSize: 11, color: '#333' }}>
              <strong>{caseData.payingParent || "Andrew Byrne"}</strong><br/>
              <span style={{ fontSize: 10 }}>NRP</span>
            </div>
            <div style={{ width: 14, height: 14, borderRadius: '50%', backgroundColor: '#005b9f', color: '#fff', fontSize: 10, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>i</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button style={{ ...styles.button, backgroundColor: '#fff', color: '#005b9f', fontWeight: 'bold' }}>💳 Take Payment</button>
          <button style={{ ...styles.button, backgroundColor: '#fff', color: '#005b9f', fontWeight: 'bold' }}>📞 Manage Contacts</button>
          <button style={{ ...styles.button, backgroundColor: '#fff', color: '#005b9f', fontWeight: 'bold' }}>✉️ Correspondence</button>
          <button style={{ ...styles.button, backgroundColor: '#fff', color: '#005b9f', fontWeight: 'bold' }}>All Notes</button>
          <button style={{ ...styles.button, backgroundColor: '#fff', color: '#005b9f', fontWeight: 'bold' }}>➕ Add / View Notes</button>
        </div>
      </div>

      <div style={{ padding: 16, display: 'flex', gap: 16, flex: 1 }}>
        {/* Left Col: Create SR */}
        <div style={{ width: '280px' }}>
          <div style={{ backgroundColor: '#f5f7f9', border: '1px solid #dcdcdc', borderRadius: 4, padding: 16 }}>
            <div style={{ fontWeight: 'bold', fontSize: 12, marginBottom: 12, color: '#1a3b5c' }}>Create SR</div>
            <div style={{ display: 'flex', border: '1px solid #c0c0c0', borderRadius: 4, backgroundColor: '#fff', padding: '4px 8px', alignItems: 'center' }}>
              <input style={{ border: 'none', outline: 'none', flex: 1, fontSize: 11, color: '#666' }} placeholder="Write Process>Area>Sub Area" />
              <span style={{ color: '#999', fontSize: 14 }}>🔍</span>
            </div>
            <div style={{ marginTop: 24, fontSize: 11 }}>
              <i style={{ color: '#666' }}>Last Modified Processes:</i><br/>
              <div style={{ marginTop: 8 }}>
                <a href="#" style={{ color: '#005ea5', textDecoration: 'underline' }}>GDPR Inhibition&gt;Review GDPR Inhibition</a>
              </div>
            </div>
          </div>
        </div>

        {/* Right Col: Client Details */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ backgroundColor: '#f5f7f9', border: '1px solid #dcdcdc', borderRadius: 4, padding: '0 16px 16px 16px' }}>
            {/* Tabs */}
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #dcdcdc', padding: '12px 0' }}>
              <div style={{ fontWeight: 'bold', fontSize: 12, color: '#1a3b5c' }}>Client Details</div>
              <div style={{ display: 'flex', gap: 16, fontSize: 11 }}>
                <span style={{ fontWeight: 'bold', color: '#005ea5', borderBottom: '2px solid #005ea5', paddingBottom: 11, marginBottom: -12 }}>Contact Details</span>
                <span style={{ color: '#005ea5', cursor: 'pointer' }}>Personal Details</span>
                <span style={{ color: '#005ea5', cursor: 'pointer' }}>Relationships</span>
              </div>
            </div>
            
            {/* Form Fields */}
            <div style={{ display: 'flex', gap: 16, padding: '16px 0', borderBottom: '1px solid #eee' }}>
              <div style={{ flex: 1, backgroundColor: '#fff', border: '1px solid #dcdcdc', borderRadius: 4, padding: 8, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <span style={{ fontSize: 10, color: '#666', marginBottom: 4, textAlign: 'center' }}>Contact<br/>Required</span>
                <input type="checkbox" checked readOnly />
              </div>
              <div style={{ flex: 2, backgroundColor: '#fff', border: '1px solid #dcdcdc', borderRadius: 4, padding: 8 }}>
                <span style={{ fontSize: 10, color: '#666', display: 'block', marginBottom: 4 }}>Contact Required Reason</span>
                <select style={{ ...styles.inputBox, padding: '2px 4px' }}><option>Batch Update</option></select>
              </div>
              <div style={{ flex: 2, backgroundColor: '#fff', border: '1px solid #dcdcdc', borderRadius: 4, padding: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                <span style={{ fontSize: 11, color: '#333' }}>Suppression</span>
                <span style={{ border: '1px solid #ccc', padding: '2px 6px', fontSize: 10, borderRadius: 2 }}>OFF</span>
                <span style={{ color: '#25D366', fontSize: 14 }}>💬</span>
              </div>
              <div style={{ flex: 1, textAlign: 'center' }}>
                <span style={{ fontSize: 10, color: '#666' }}>Special<br/>Requirements</span>
                <div style={{ marginTop: 4, fontSize: 11 }}>-</div>
              </div>
              <div style={{ flex: 1, textAlign: 'center' }}>
                <span style={{ fontSize: 10, color: '#666' }}>Onboarded</span>
                <div style={{ marginTop: 4, fontSize: 11, fontWeight: 'bold' }}>Not Onboarded</div>
              </div>
              <div style={{ flex: 1, textAlign: 'center' }}>
                <span style={{ fontSize: 10, color: '#666' }}>Cluster</span>
                <div style={{ marginTop: 4, fontSize: 11 }}>-</div>
              </div>
            </div>

            {/* Icons row */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, paddingTop: 16 }}>
              <div style={{ flex: 1, maxWidth: 120, position: 'relative' }}>
                <HighlightWrapper highlighted={hl('phone')}>
                  <div style={{ backgroundColor: '#136bba', color: '#fff', borderRadius: 4, padding: '16px 8px', textAlign: 'center', cursor: 'pointer', height: 70, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                    <div style={{ fontSize: 20 }}>📞</div>
                    <div style={{ fontSize: 10, fontWeight: 'bold', marginTop: 8 }}>Telephone &amp; SMS</div>
                  </div>
                </HighlightWrapper>
              </div>
              
              <div style={{ flex: 1, maxWidth: 120, position: 'relative', display: 'flex', flexDirection: 'column' }}>
                <div style={{ fontSize: 9, color: '#005ea5', textDecoration: 'underline', textAlign: 'center', marginBottom: 4, cursor: 'pointer' }}>Check Account Status ?</div>
                <div style={{ backgroundColor: '#f9f9f9', border: '1px solid #e0e0e0', color: '#666', borderRadius: 4, padding: '8px', textAlign: 'center', cursor: 'pointer', height: 70, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
                  <div style={{ fontSize: 20 }}>⚙️</div>
                  <div style={{ fontSize: 10, marginTop: 4 }}>Self Service</div>
                </div>
              </div>

              <div style={{ flex: 1, maxWidth: 120, position: 'relative', display: 'flex', flexDirection: 'column' }}>
                <div style={{ fontSize: 9, color: '#d32f2f', textAlign: 'center', marginBottom: 4, fontWeight: 'bold' }}>No Email Address Held</div>
                <div style={{ backgroundColor: '#f9f9f9', border: '1px solid #e0e0e0', color: '#666', borderRadius: 4, padding: '8px', textAlign: 'center', cursor: 'pointer', height: 70, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
                  <div style={{ fontSize: 20, position: 'relative' }}>
                    ✉️
                    <span style={{ position: 'absolute', top: -4, right: -4, width: 8, height: 8, backgroundColor: '#d32f2f', borderRadius: '50%' }}></span>
                  </div>
                  <div style={{ fontSize: 10, marginTop: 4 }}>Email</div>
                </div>
              </div>

              <div style={{ flex: 1, maxWidth: 120, position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
                <div style={{ backgroundColor: '#f9f9f9', border: '1px solid #e0e0e0', color: '#666', borderRadius: 4, padding: '8px', textAlign: 'center', cursor: 'pointer', height: 70, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
                  <div style={{ fontSize: 20 }}>💬</div>
                  <div style={{ fontSize: 10, marginTop: 4 }}>Webchat</div>
                </div>
              </div>

              <div style={{ flex: 1, maxWidth: 120, position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
                <div style={{ backgroundColor: '#f9f9f9', border: '1px solid #e0e0e0', color: '#666', borderRadius: 4, padding: '8px', textAlign: 'center', cursor: 'pointer', height: 70, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
                  <div style={{ fontSize: 20 }}>📍</div>
                  <div style={{ fontSize: 10, marginTop: 4 }}>Address</div>
                </div>
              </div>
            </div>
          </div>

          <div style={{ flex: 1, position: 'relative' }}>
            <div style={{ fontWeight: 'bold', fontSize: 12, color: '#1a3b5c', marginBottom: 8 }}>Telephone &amp; SMS</div>
            <div style={{ fontSize: 11, color: '#333', display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ color: '#25D366', fontSize: 14 }}>✅</span> Mobile Number Verified
            </div>
            <div style={{ position: 'absolute', right: 0, top: 0, color: '#005ea5', fontSize: 11, textDecoration: 'underline', cursor: 'pointer' }}>
              📝 Update details
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 'auto' }}>
            <button style={{ backgroundColor: '#136bba', color: '#fff', border: 'none', borderRadius: 4, padding: '8px 16px', fontSize: 12, fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}>
              👤 Caseworker Support
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function IncomeScreen({ caseData, hl }) {
  return (
    <div style={{ padding: 12, backgroundColor: '#f4f6f9', height: '100%' }}>
      <div style={{ display:'flex', gap:8, marginBottom:8 }}>
        <button style={styles.button}>Get HMRC Income</button>
        <button style={styles.button}>Provisional Tolerance Check</button>
      </div>

      <div style={styles.applet}>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>Income Name</th>
              <th style={styles.th}>Total Amount</th>
              <th style={styles.th}>Tax Year</th>
              <th style={styles.th}>Currency</th>
              <th style={styles.th}>Start Date</th>
              <th style={styles.th}>End Date</th>
              <th style={styles.th}>Active</th>
              <th style={styles.th}>Source</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={styles.td(true)}><HighlightWrapper highlighted={hl('income')}>Earned Income...</HighlightWrapper></td>
              <td style={styles.td(true)}>{caseData.currentIncome}</td>
              <td style={styles.td(true)}>2025</td>
              <td style={styles.td(true)}>GBP</td>
              <td style={styles.td(true)}>07/12/2018</td>
              <td style={styles.td(true)}></td>
              <td style={styles.td(true)}>Y</td>
              <td style={styles.td(true)}>PAYE</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div style={styles.applet}>
        <div style={styles.appletHeader}>Income Account</div>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>Income Type</th>
              <th style={styles.th}>Status</th>
              <th style={styles.th}>Annual Gross</th>
              <th style={styles.th}>Total Amount</th>
              <th style={styles.th}>Start Date</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={styles.td(true)}>Initial Assessme...</td>
              <td style={styles.td(true)}>Active</td>
              <td style={styles.td(true)}>{caseData.currentIncome}</td>
              <td style={styles.td(true)}>{caseData.currentIncome}</td>
              <td style={styles.td(true)}>07/12/2018</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div style={styles.applet}>
        <div style={styles.appletHeader}>Account Income Details</div>
        <div style={{ padding: 16, display: 'flex', gap: 40 }}>
          <table style={{ fontSize: 11 }}>
            <tbody>
              <tr><td style={{ textAlign: 'right', paddingRight: 8 }}>Income Type:</td><td><select style={styles.inputBox}><option>Initial Assessment</option></select></td></tr>
              <tr><td style={{ textAlign: 'right', paddingRight: 8 }}>Status:</td><td><select style={styles.inputBox}><option>Active</option></select></td></tr>
              <tr><td style={{ textAlign: 'right', paddingRight: 8 }}>Phone Number:</td><td><input style={styles.inputBox} /></td></tr>
            </tbody>
          </table>
          <table style={{ fontSize: 11 }}>
            <tbody>
              <tr><td style={{ textAlign: 'right', paddingRight: 8 }}>Annual Gross Income:</td><td><HighlightWrapper highlighted={hl('income')}><input style={styles.inputBox} defaultValue={caseData.currentIncome} /></HighlightWrapper></td></tr>
              <tr><td style={{ textAlign: 'right', paddingRight: 8 }}>Annual Pension Cont:</td><td><input style={styles.inputBox} defaultValue="£0.00" /></td></tr>
              <tr><td style={{ textAlign: 'right', paddingRight: 8 }}>Start Date:</td><td><input style={styles.inputBox} defaultValue="07/12/2018" /></td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function COIActionScreen({ caseData, hl }) {
  return (
    <div style={{ padding: 16, backgroundColor: '#eef2f5', height: '100%' }}>
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div style={{ fontSize: 16, color: '#4a5b6c' }}>
          Request for '<span style={{ fontWeight: 'bold' }}>Change of Income</span>' <span style={{ color: '#7a8b9c' }}>(SR: 1-46701658496)</span>
        </div>
        <div style={{ display: 'flex', gap: 16, fontSize: 11 }}>
          <a href="#" style={{ color: '#005ea5', textDecoration: 'underline' }}>Correspondence</a>
          <a href="#" style={{ color: '#005ea5', textDecoration: 'underline' }}>Add / View Notes</a>
        </div>
      </div>

      {/* Main Grid Top */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 24, marginBottom: 32, fontSize: 11, color: '#333' }}>
        <div>
          <div style={{ color: '#666', marginBottom: 4 }}>Request Channel</div>
          <div style={{ fontWeight: 'bold' }}>Call</div>
        </div>
        <div>
          <div style={{ color: '#666', marginBottom: 4 }}>Request Source</div>
          <div style={{ fontWeight: 'bold' }}>NRP</div>
        </div>
        <div>
          <div style={{ color: '#666', marginBottom: 4 }}>Request Status</div>
          <div><a href="#" style={{ color: '#005ea5', textDecoration: 'underline', fontWeight: 'bold' }}>Eligible for MR</a></div>
        </div>
        <div></div>

        <div>
          <div style={{ color: '#666', marginBottom: 4 }}>NRP Name</div>
          <div style={{ fontWeight: 'bold' }}>{caseData.payingParent || "James Jones"}</div>
        </div>
        <div>
          <div style={{ color: '#666', marginBottom: 4 }}>NINO/SCIN</div>
          <div style={{ fontWeight: 'bold' }}>{caseData.niNumber || "JP101336A/121000600631"}</div>
        </div>
        <div>
          <div style={{ color: '#666', marginBottom: 4 }}>Last Assessed Income</div>
          <div style={{ fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 4 }}>
            {caseData.currentIncome || "£50,000.00"} 
            <div style={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: '#005b9f', color: '#fff', fontSize: 9, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>i</div>
          </div>
        </div>
        <div>
          <div style={{ color: '#666', marginBottom: 4 }}>Income Source</div>
          <div style={{ fontWeight: 'bold' }}>NRP Provided</div>
        </div>
      </div>

      {/* Main Grid Bottom */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
        {/* Panel 1: Employed Income */}
        <div style={{ backgroundColor: '#f9fafc', border: '1px solid #dcdcdc', borderRadius: 4, padding: 16, minHeight: 180, position: 'relative' }}>
          <div style={{ fontWeight: 'bold', fontSize: 12, color: '#1a3b5c', marginBottom: 24, display: 'flex', justifyContent: 'space-between' }}>
            Employed Income
            <span style={{ color: '#a0b0c0' }}>⚙️</span>
          </div>
          <div style={{ fontSize: 10, color: '#666', marginBottom: 4 }}>Stated Income (Regular)</div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12 }}>
            <HighlightWrapper highlighted={hl('reason')}>
              <select style={{ ...styles.inputBox, padding: '4px', width: 90, backgroundColor: '#f0f0f0' }}>
                <option>Annually</option>
              </select>
            </HighlightWrapper>
            <HighlightWrapper highlighted={hl('newIncome')}>
              <div style={{ display: 'flex', alignItems: 'center', border: '1px solid #ccc', backgroundColor: '#fff', borderRadius: 2 }}>
                <span style={{ padding: '4px 6px', color: '#666', borderRight: '1px solid #eee' }}>£</span>
                <input style={{ border: 'none', outline: 'none', padding: '4px', width: 70, fontSize: 11 }} defaultValue="15000" />
              </div>
            </HighlightWrapper>
          </div>
          <div style={{ fontSize: 11, color: '#333' }}>
            <span style={{ color: '#666' }}>Annual:</span> <strong>£15,000.00</strong>
          </div>
        </div>

        {/* Panel 2: Add Panel */}
        <div style={{ backgroundColor: '#f9fafc', border: '1px solid #dcdcdc', borderRadius: 4, padding: 16, minHeight: 180, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center' }}>
          <div style={{ width: 24, height: 24, borderRadius: '50%', border: '1px solid #005ea5', color: '#005ea5', display: 'flex', justifyContent: 'center', alignItems: 'center', cursor: 'pointer', marginBottom: 8, fontWeight: 'bold' }}>+</div>
          <div style={{ fontSize: 10, color: '#005ea5', fontWeight: 'bold' }}>Add</div>
        </div>

        {/* Panel 3: Summary */}
        <div style={{ backgroundColor: '#f9fafc', border: '1px solid #dcdcdc', borderRadius: 4, padding: 16, minHeight: 180, position: 'relative' }}>
          <div style={{ fontWeight: 'bold', fontSize: 12, color: '#1a3b5c', marginBottom: 24 }}>Summary</div>
          
          <div style={{ fontSize: 11, color: '#333', marginBottom: 16 }}>
            <div style={{ color: '#666', marginBottom: 2 }}>Last Assessed Income</div>
            <div style={{ fontWeight: 'bold' }}>{caseData.currentIncome || "£50,000.00"}</div>
          </div>
          
          <HighlightWrapper highlighted={hl('newCalc')}>
            <div style={{ fontSize: 11, color: '#333' }}>
              <div style={{ color: '#666', marginBottom: 2 }}>Total Stated Income</div>
              <div style={{ fontWeight: 'bold' }}>£15,000.00</div>
            </div>
          </HighlightWrapper>
          <div style={{ position: 'absolute', right: 16, top: 16, color: '#666', fontSize: 16 }}>🔍</div>
        </div>
      </div>
    </div>
  );
}

function PaymentsScreen({ caseData, hl }) {
  return (
    <div style={{ padding: 12, backgroundColor: '#f4f6f9', height: '100%' }}>
      <div style={{ display: 'flex', gap: 16 }}>
        <div style={{ flex: 1 }}>
          <div style={styles.applet}>
            <div style={styles.appletHeader}>Payment Arrears</div>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Start Date</th>
                  <th style={styles.th}>No Of Periods</th>
                  <th style={styles.th}>Total Amount</th>
                  <th style={styles.th}>Account Number</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={styles.td(true)}>02/05/2026</td>
                  <td style={styles.td(true)}>9</td>
                  <td style={styles.td(true)}>
                    <HighlightWrapper highlighted={hl('arrears')}>£131.00</HighlightWrapper>
                  </td>
                  <td style={styles.td(true)}>3000534598</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div style={styles.applet}>
            <div style={styles.appletHeader}>Liability Schedule</div>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Line Reference</th>
                  <th style={styles.th}>Due Type</th>
                  <th style={styles.th}>Posted Date</th>
                  <th style={styles.th}>Amount Due</th>
                </tr>
              </thead>
              <tbody>
                {[1,2,3,4,5].map(i => (
                  <tr key={i}>
                    <td style={styles.td(false)}>9999771177{i}</td>
                    <td style={styles.td(false)}>Call Charge - OGM</td>
                    <td style={styles.td(false)}>13/01/2026</td>
                    <td style={styles.td(false)}>£20.15</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        
        <div style={{ flex: 1 }}>
          <div style={styles.applet}>
            <div style={styles.appletHeader}>MOP Payment Details</div>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Method Of Payment</th>
                  <th style={styles.th}>Collection Date</th>
                  <th style={styles.th}>Collection Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={styles.td(true)}>Maintenance Direct</td>
                  <td style={styles.td(true)}>02/03/2026</td>
                  <td style={styles.td(true)}>£131.00</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div style={styles.applet}>
            <div style={styles.appletHeader}>Promise To Pay Schedule</div>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>NRP Account Num</th>
                  <th style={styles.th}>Amount Due</th>
                  <th style={styles.th}>Payment Status</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={styles.td(true)}>3000534600</td>
                  <td style={styles.td(true)}>£314.61</td>
                  <td style={styles.td(true)}>Active</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

function NotesScreen({ caseData, hl }) {
  return (
    <div style={{ padding: 12, backgroundColor: '#f4f6f9', height: '100%' }}>
      <div style={styles.applet}>
        <div style={{ ...styles.appletHeader, display: 'flex', gap: 8, justifyContent: 'flex-start' }}>
          <span>Notes List</span>
          <button style={styles.button}>New</button>
          <button style={styles.button}>Delete</button>
        </div>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>Created</th>
              <th style={styles.th}>Type</th>
              <th style={styles.th}>Status</th>
              <th style={styles.th}>Creator</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={styles.td(true)}>
                <HighlightWrapper highlighted={hl('noteType')}>14/02/2026 10:15</HighlightWrapper>
              </td>
              <td style={styles.td(true)}>Phone call — inbound</td>
              <td style={styles.td(true)}>Private</td>
              <td style={styles.td(true)}>Andrew Byrne</td>
            </tr>
            <tr>
              <td style={styles.td(false)}>03/11/2025 14:22</td>
              <td style={styles.td(false)}>Annual review</td>
              <td style={styles.td(false)}>Public</td>
              <td style={styles.td(false)}>System</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div style={styles.applet}>
        <div style={styles.appletHeader}>Note Detail</div>
        <div style={{ padding: 16 }}>
          <table style={{ fontSize: 11, width: '100%' }}>
            <tbody>
              <tr>
                <td style={{ textAlign: 'right', paddingRight: 8, width: 120 }}>Note Type:</td>
                <td style={{ width: 250 }}><select style={styles.inputBox}><option>Phone call — inbound</option></select></td>
                <td style={{ textAlign: 'right', paddingRight: 8, width: 120 }}>Status:</td>
                <td><select style={styles.inputBox}><option>Private</option></select></td>
              </tr>
              <tr>
                <td style={{ textAlign: 'right', paddingRight: 8, verticalAlign: 'top', paddingTop: 8 }}>Note Text:</td>
                <td colSpan="3" style={{ paddingTop: 8 }}>
                  <HighlightWrapper highlighted={hl('noteText')}>
                    <textarea style={{ ...styles.inputBox, height: 100, resize: 'vertical' }} defaultValue="Spoke to paying parent regarding change of income due to job loss." />
                  </HighlightWrapper>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function SiebelScreenRender({ screenId, caseData, highlightFields }) {
  const hl = (field) => highlightFields.includes(field);
  
  let Content = ContactSummaryScreen;
  if (screenId === 'income_details') Content = IncomeScreen;
  if (screenId === 'income_action') Content = COIActionScreen;
  if (screenId === 'payment_history') Content = PaymentsScreen;
  if (screenId === 'notes_screen') Content = NotesScreen;

  return (
    <div style={styles.container}>
      <Content caseData={caseData} hl={hl} />
    </div>
  );
}
