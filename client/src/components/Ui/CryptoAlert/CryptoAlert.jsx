import React, { useState, useEffect } from 'react';
import {
    Box,
    TextField,
    Button,
    Switch,
    FormControlLabel,
    Alert,
    Snackbar,
    Paper,
    Typography,
    Chip,
    Card,
    CardContent,
    IconButton,
    Tooltip,
    Fade,
    MenuItem,
    Select,
    InputLabel,
    FormControl
} from '@mui/material';
import {
    NotificationsActive,
    Delete,
    Warning
} from '@mui/icons-material';

const useLocalStorage = (key, initialValue) => {
    const [storedValue, setStoredValue] = useState(() => {
        try {
            if (typeof window === 'undefined') return initialValue;
            const item = window.localStorage.getItem(key);
            return item ? JSON.parse(item) : initialValue;
        } catch (error) {
            console.error(`Error loading ${key} from localStorage:`, error);
            return initialValue;
        }
    });

    const setValue = (value) => {
        try {
            const valueToStore = value instanceof Function ? value(storedValue) : value;
            setStoredValue(valueToStore);
            if (typeof window !== 'undefined') {
                window.localStorage.setItem(key, JSON.stringify(valueToStore));
            }
        } catch (error) {
            console.error(`Error saving ${key} to localStorage:`, error);
        }
    };

    return [storedValue, setValue];
};

const CryptoAlert = ({ cryptos }) => {
    const [selectedCrypto, setSelectedCrypto] = useState('');
    const [threshold, setThreshold] = useState('');
    const [condition, setCondition] = useState('below'); // 'below' or 'above'
    const [forceAlert, setForceAlert] = useState(false);
    const [openAlert, setOpenAlert] = useState(false);
    const [alertMessage, setAlertMessage] = useState('');
    const [activeAlerts, setActiveAlerts] = useLocalStorage('cryptoAlerts', []);
    const [notificationPermission, setNotificationPermission] = useState('default');
    const [hasLoaded, setHasLoaded] = useState(false);

    useEffect(() => {
        if ('Notification' in window) {
            setNotificationPermission(Notification.permission);
        }
        setHasLoaded(true);
    }, []);

    useEffect(() => {
        if (!hasLoaded || activeAlerts.length === 0) return;

        let triggeredAlert = null;

        activeAlerts.forEach(alert => {
            const crypto = cryptos.find(c => c.id === alert.cryptoId);
            if (crypto) {
                const isConditionMet = alert.condition === 'below'
                    ? crypto.price <= alert.threshold
                    : crypto.price >= alert.threshold;

                if (isConditionMet) {
                    triggeredAlert = { ...alert, currentPrice: crypto.price };
                }
            }
        });

        if (triggeredAlert && !openAlert) {
            showAlert(triggeredAlert);
        }
    }, [cryptos, activeAlerts, openAlert, hasLoaded]);

    const requestNotificationPermission = async () => {
        if (!('Notification' in window)) {
            console.log('Este navegador não suporta notificações');
            return;
        }

        try {
            const permission = await Notification.requestPermission();
            setNotificationPermission(permission);
            if (permission === 'granted') {
                showTestNotification();
            }
        } catch (error) {
            console.error('Erro ao solicitar permissão:', error);
        }
    };

    const showTestNotification = () => {
        if (notificationPermission === 'granted') {
            new Notification('Alertas de Criptomoeda Ativados!', {
                body: 'Você receberá notificações quando suas criptomoedas monitoradas atingirem os valores definidos.',
                icon: '/favicon.ico',
                tag: 'crypto-alert-enabled'
            });
        }
    };

    const showAlert = (alert) => {
        const crypto = cryptos.find(c => c.id === alert.cryptoId);
        if (!crypto) return;

        const message = `🚨 ${crypto.name} (${crypto.symbol}) ${alert.condition === 'below' ? 'caiu para' : 'subiu para'} $${crypto.price.toFixed(2)} - Limite: $${alert.threshold}`;

        if (notificationPermission === 'granted') {
            try {
                new Notification('Alerta de Criptomoeda!', {
                    body: message,
                    icon: '/favicon.ico',
                    requireInteraction: true,
                    tag: `crypto-alert-${crypto.id}-${Date.now()}`
                });
            } catch (error) {
                console.error('Erro ao criar notificação:', error);
            }
        }

        setAlertMessage(message);
        setOpenAlert(true);
    };

    const handleAddAlert = () => {
        if (!selectedCrypto || !threshold) {
            alert('Por favor, selecione uma criptomoeda e defina um valor limite.');
            return;
        }

        const crypto = cryptos.find(c => c.id === selectedCrypto);
        if (!crypto) return;

        const newAlert = {
            id: Date.now() + Math.random(),
            cryptoId: selectedCrypto,
            cryptoSymbol: crypto.symbol,
            cryptoName: crypto.name,
            threshold: parseFloat(threshold),
            condition: condition,
            createdAt: new Date().toISOString()
        };

        setActiveAlerts(prev => [...prev, newAlert]);
        setSelectedCrypto('');
        setThreshold('');

        if (notificationPermission === 'granted') {
            new Notification('Alerta de Criptomoeda Configurado!', {
                body: `Monitorando ${crypto.name} (${crypto.symbol}) ${condition === 'below' ? 'abaixo' : 'acima'} de $${threshold}`,
                icon: '/favicon.ico'
            });
        }
    };

    const handleRemoveAlert = (alertId) => {
        setActiveAlerts(prev => prev.filter(alert => alert.id !== alertId));
    };

    const handleForceAlertChange = (event) => {
        setForceAlert(event.target.checked);
        if (event.target.checked && selectedCrypto && threshold) {
            const crypto = cryptos.find(c => c.id === selectedCrypto);
            if (crypto) {
                const testAlert = {
                    cryptoId: selectedCrypto,
                    cryptoName: crypto.name,
                    cryptoSymbol: crypto.symbol,
                    threshold: parseFloat(threshold),
                    condition: condition,
                    currentPrice: crypto.price
                };
                showAlert(testAlert);
            }
        }
    };

    const handleCloseAlert = () => {
        setOpenAlert(false);
        setForceAlert(false);
    };

    const getCurrentPrice = (cryptoId) => {
        const crypto = cryptos.find(c => c.id === cryptoId);
        return crypto ? `$${crypto.price.toFixed(2)}` : 'N/A';
    };

    const getAlertStatus = (alert) => {
        const crypto = cryptos.find(c => c.id === alert.cryptoId);
        if (!crypto) return 'crypto-not-found';

        const isConditionMet = alert.condition === 'below'
            ? crypto.price <= alert.threshold
            : crypto.price >= alert.threshold;

        return isConditionMet ? 'alert-triggered' : 'alert-active';
    };

    if (!hasLoaded) {
        return (
            <Paper elevation={2} sx={{ padding: 3, marginTop: 4, textAlign: 'center' }}>
                <Typography>Carregando alertas de criptomoedas...</Typography>
            </Paper>
        );
    }

    return (
        <Paper elevation={2} sx={{ padding: 3, marginTop: 10, marginBottom: 10 }}>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <NotificationsActive color="primary" />
                Alertas de Criptomoeda
            </Typography>

            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center', mb: 3 }}>
                <TextField
                    select
                    label="Criptomoeda"
                    value={selectedCrypto}
                    onChange={(e) => setSelectedCrypto(e.target.value)}
                    sx={{ minWidth: 200 }}
                    SelectProps={{ native: true }}
                >
                    <option value=""> </option>
                    {cryptos.map((crypto) => (
                        <option key={crypto.id} value={crypto.id}>
                            {crypto.name} ({crypto.symbol}) - ${crypto.price.toFixed(2)}
                        </option>
                    ))}
                </TextField>

                <FormControl sx={{ minWidth: 120 }}>
                    <InputLabel>Condição</InputLabel>
                    <Select
                        value={condition}
                        onChange={(e) => setCondition(e.target.value)}
                        label="Condição"
                    >
                        <MenuItem value="below">Abaixo de</MenuItem>
                        <MenuItem value="above">Acima de</MenuItem>
                    </Select>
                </FormControl>

                <TextField
                    label="Valor Limite (USD)"
                    type="number"
                    value={threshold}
                    onChange={(e) => setThreshold(e.target.value)}
                    placeholder="Ex: 50000"
                    sx={{ minWidth: 150 }}
                />

                <Button
                    variant="contained"
                    onClick={handleAddAlert}
                    disabled={!selectedCrypto || !threshold}
                    startIcon={<NotificationsActive />}
                >
                    Adicionar Alerta
                </Button>

                <FormControlLabel
                    control={
                        <Switch
                            checked={forceAlert}
                            onChange={handleForceAlertChange}
                            color="warning"
                        />
                    }
                    label="Forçar Teste"
                />
            </Box>

            <Box sx={{ mb: 3 }}>
                {notificationPermission !== 'granted' && (
                    <Alert
                        severity="info"
                        action={
                            <Button
                                color="inherit"
                                size="small"
                                onClick={requestNotificationPermission}
                            >
                                Ativar
                            </Button>
                        }
                    >
                        Permita notificações para receber alertas do sistema
                    </Alert>
                )}

                {notificationPermission === 'granted' && (
                    <Chip
                        icon={<NotificationsActive />}
                        label="Notificações Ativas"
                        color="success"
                        variant="outlined"
                    />
                )}
            </Box>

            {activeAlerts.length > 0 && (
                <Box sx={{ mt: 3 }}>
                    <Typography variant="subtitle1" gutterBottom>
                        Alertas Ativos ({activeAlerts.length})
                    </Typography>

                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        {activeAlerts.map((alert) => {
                            const status = getAlertStatus(alert);
                            return (
                                <Fade in key={alert.id}>
                                    <Card
                                        variant="outlined"
                                        sx={{
                                            backgroundColor: status === 'alert-triggered' ? '#fff3cd' : '#f8f9fa',
                                            borderColor: status === 'alert-triggered' ? '#ffc107' : 'divider',
                                            borderWidth: status === 'alert-triggered' ? 2 : 1
                                        }}
                                    >
                                        <CardContent sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <Box>
                                                <Typography variant="body1" fontWeight="bold">
                                                    {alert.cryptoName} ({alert.cryptoSymbol})
                                                </Typography>
                                                <Typography variant="body2" color="text.secondary">
                                                    Alerta {alert.condition === 'below' ? 'abaixo' : 'acima'} de: <strong>${alert.threshold}</strong>
                                                </Typography>
                                                <Typography
                                                    variant="caption"
                                                    color={status === 'alert-triggered' ? 'error' : 'text.secondary'}
                                                    fontWeight={status === 'alert-triggered' ? 'bold' : 'normal'}
                                                >
                                                    Valor atual: {getCurrentPrice(alert.cryptoId)}
                                                    {status === 'alert-triggered' && ' ⚠️ ALERTA ATIVADO!'}
                                                </Typography>
                                            </Box>

                                            <Tooltip title="Remover alerta">
                                                <IconButton
                                                    color="error"
                                                    size="small"
                                                    onClick={() => handleRemoveAlert(alert.id)}
                                                >
                                                    <Delete />
                                                </IconButton>
                                            </Tooltip>
                                        </CardContent>
                                    </Card>
                                </Fade>
                            );
                        })}
                    </Box>
                </Box>
            )}

            {activeAlerts.length === 0 && (
                <Alert severity="info">
                    Nenhum alerta de criptomoeda configurado. Adicione um alerta para monitorar suas criptomoedas.
                </Alert>
            )}

            <Snackbar
                open={openAlert}
                autoHideDuration={15000}
                onClose={handleCloseAlert}
                anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
            >
                <Alert
                    onClose={handleCloseAlert}
                    severity="warning"
                    sx={{ width: '100%', minWidth: 400, maxWidth: 500 }}
                    icon={<Warning fontSize="large" />}
                >
                    <Typography variant="h6" gutterBottom>
                        🚨 Alerta de Criptomoeda!
                    </Typography>
                    <Typography variant="body1">
                        {alertMessage}
                    </Typography>
                    <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
                        <Button
                            variant="outlined"
                            color="inherit"
                            size="small"
                            onClick={handleCloseAlert}
                        >
                            Fechar
                        </Button>
                        <Button
                            variant="contained"
                            color="warning"
                            size="small"
                            onClick={() => {
                                handleCloseAlert();
                            }}
                        >
                            Ver Alertas
                        </Button>
                    </Box>
                </Alert>
            </Snackbar>
        </Paper>
    );
};

export default CryptoAlert;