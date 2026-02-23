export const formatCurrency = (amount: number | string): string => {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    return `S/.${(num || 0).toFixed(2)}`;
};

export const formatDate = (dateStr: string): string => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('es-PE', {
        day: '2-digit', month: '2-digit', year: 'numeric',
    });
};

export const formatDateTime = (dateStr: string): string => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleString('es-PE', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
    });
};

export const cn = (...classes: (string | undefined | false | null)[]): string =>
    classes.filter(Boolean).join(' ');

export const getErrorMessage = (err: any): string =>
    err?.response?.data?.error || err?.message || 'Error inesperado';
