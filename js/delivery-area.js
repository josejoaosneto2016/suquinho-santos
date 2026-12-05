(() => {
  const neighborhoods = new Set(['parque shalom', 'calhau']);
  const parts = address => String(address || '').trim().split(/\s+[-–—]\s+/);
  const normalize = value => value.trim().toLocaleLowerCase('pt-BR').replace(/\s+/g, ' ');

  window.suquinhosDeliveryArea = {
    error(address) {
      const fields = parts(address);
      if (fields.length !== 4 || fields.some(part => !/\p{L}/u.test(part))) {
        return 'Informe cidade, estado, bairro e casa ou condomínio na primeira linha, separados por espaço, hífen e espaço.';
      }
      if (!this.accepts(address)) return 'Entregamos somente no Parque Shalom e no Calhau.';
      return '';
    },
    accepts(address) {
      const fields = parts(address);
      return fields.length === 4 && neighborhoods.has(normalize(fields[2]));
    }
  };
})();
