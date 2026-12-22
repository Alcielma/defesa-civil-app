import {
  dataBrParaIso,
  dataIsoParaBr,
  formatarCpf,
  formatarTamanhoArquivo,
  formatarTelefone,
  mascararDataBr,
} from './formatters';

describe('datas no formato brasileiro', () => {
  it('mascararDataBr insere as barras enquanto digita e limita a 8 dígitos', () => {
    expect(mascararDataBr('14')).toBe('14');
    expect(mascararDataBr('1412')).toBe('14/12');
    expect(mascararDataBr('14122026')).toBe('14/12/2026');
    expect(mascararDataBr('14/12/20269999')).toBe('14/12/2026');
    expect(mascararDataBr('ab14c')).toBe('14');
  });

  it('dataBrParaIso converte só datas completas e existentes', () => {
    expect(dataBrParaIso('14/12/2026')).toBe('2026-12-14');
    expect(dataBrParaIso('29/02/2028')).toBe('2028-02-29'); // bissexto
    expect(dataBrParaIso('29/02/2026')).toBe('');
    expect(dataBrParaIso('31/04/2026')).toBe('');
    expect(dataBrParaIso('14/12')).toBe('');
  });

  it('dataIsoParaBr ignora o horário (sem deslocar o dia pelo fuso)', () => {
    expect(dataIsoParaBr('2026-12-14')).toBe('14/12/2026');
    expect(dataIsoParaBr('2026-12-14T00:00:00.000000Z')).toBe('14/12/2026');
    expect(dataIsoParaBr('')).toBe('');
  });
});

describe('máscaras', () => {
  it('formatarCpf', () => {
    expect(formatarCpf('52998224725')).toBe('529.982.247-25');
    expect(formatarCpf('529982')).toBe('529.982');
  });

  it('formatarTelefone diferencia fixo e celular', () => {
    expect(formatarTelefone('8712345678')).toBe('(87) 1234-5678');
    expect(formatarTelefone('87912345678')).toBe('(87) 91234-5678');
  });

  it('formatarTamanhoArquivo', () => {
    expect(formatarTamanhoArquivo(0)).toBe('0 B');
    expect(formatarTamanhoArquivo(1024)).toBe('1 KB');
    expect(formatarTamanhoArquivo(5242880)).toBe('5 MB');
  });
});
