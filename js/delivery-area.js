(() => {
  const neighborhoods = new Set(['parque shalom', 'calhau']);
  const parts = address => String(address || '').trim().split(/\s+[-–—]\s+/);
  const normalize = value => value.trim().toLocaleLowerCase('pt-BR').replace(/\s+/g, ' ');

  window.suquinhosDeliveryArea = {
    parts,
    accepts(address) {
      const fields = parts(address);
      return fields.length === 4 && neighborhoods.has(normalize(fields[2]));
    }
  };
})();
