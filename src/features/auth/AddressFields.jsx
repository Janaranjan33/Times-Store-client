const fields = [
  { name: 'doorNumber', label: 'Door number', placeholder: 'House / flat number', maxLength: 50, autoComplete: 'address-line1' },
  { name: 'area', label: 'Area', placeholder: 'Street, locality, landmark', maxLength: 100, autoComplete: 'address-line2' },
  { name: 'city', label: 'City', placeholder: 'City', maxLength: 60, autoComplete: 'address-level2' },
  { name: 'district', label: 'District', placeholder: 'District', maxLength: 60 },
  { name: 'state', label: 'State', placeholder: 'State', maxLength: 50, autoComplete: 'address-level1' },
  { name: 'pincode', label: 'Pincode', placeholder: '6-digit pincode', maxLength: 6, autoComplete: 'postal-code', inputMode: 'numeric', pattern: '[0-9]{6}' },
];

export default function AddressFields({ value, onChange, requiredFields = false, className = '' }) {
  return <div className={`address-fields-grid ${className}`.trim()}>
    {fields.map((field) => {
      const isRequired = requiredFields && field.name !== 'doorNumber';
      return <label className={`address-field address-field-${field.name}`} key={field.name}>
        <span>{field.label}{!isRequired && <small>{requiredFields ? 'OPTIONAL' : 'OPTIONAL'}</small>}</span>
        <input
          name={field.name}
          type="text"
          value={value[field.name] || ''}
          onChange={onChange}
          placeholder={field.placeholder}
          maxLength={field.maxLength}
          autoComplete={field.autoComplete}
          inputMode={field.inputMode}
          pattern={field.pattern}
          title={field.name === 'pincode' ? 'Enter a 6-digit pincode.' : undefined}
          required={isRequired}
        />
      </label>;
    })}
  </div>;
}
