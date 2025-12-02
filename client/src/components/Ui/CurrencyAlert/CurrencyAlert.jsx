// CurrencyAlert.jsx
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
    Fade
} from '@mui/material';
import {
    NotificationsActive,
    Delete,
    Warning
} from '@mui/icons-material';

// Função auxiliar para gerenciar localStorage
const useLocalStorage = (key, initialValue) => {
    const [storedValue, setStoredValue] = useState(() => {
        try {
            if (typeof window === 'undefined') return initialValue;

            const item = window.localStorage.getItem(key);
            if (item) {
                console.log(`Loaded from localStorage ${key}:`, JSON.parse(item));
                return JSON.parse(item);
            }
            return initialValue;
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
                console.log(`Saved to localStorage ${key}:`, valueToStore);
            }
        } catch (error) {
            console.error(`Error saving ${key} to localStorage:`, error);
        }
    };

    return [storedValue, setValue];
};

const CurrencyAlert = ({ currencies }) => {
    const [selectedCurrency, setSelectedCurrency] = useState('');
    const [threshold, setThreshold] = useState('');
    const [forceAlert, setForceAlert] = useState(false);
    const [openAlert, setOpenAlert] = useState(false);
    const [alertMessage, setAlertMessage] = useState('');
    const [activeAlerts, setActiveAlerts] = useLocalStorage('currencyAlerts', []);
    const [notificationPermission, setNotificationPermission] = useState('default');
    const [hasLoaded, setHasLoaded] = useState(false);

    // Verificar permissão de notificação
    useEffect(() => {
        if ('Notification' in window) {
            setNotificationPermission(Notification.permission);
        }
        setHasLoaded(true);
    }, []);

    // Monitorar mudanças nas taxas de câmbio
    useEffect(() => {
        if (!hasLoaded || activeAlerts.length === 0) return;

        console.log('Monitoring alerts:', activeAlerts);
        console.log('Current currencies:', currencies);

        let triggeredAlert = null;

        activeAlerts.forEach(alert => {
            const currency = currencies.find(c => c.code === alert.currencyCode);
            console.log(`Checking ${alert.currencyCode}:`, currency ? currency.rate : 'not found');

            if (currency && currency.rate <= alert.threshold) {
                console.log(`ALERT TRIGGERED: ${currency.code} rate ${currency.rate} <= ${alert.threshold}`);
                triggeredAlert = { ...alert, currentRate: currency.rate };
            }
        });

        if (triggeredAlert && !openAlert) {
            showAlert(triggeredAlert);
        }
    }, [currencies, activeAlerts, openAlert, hasLoaded]);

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
            new Notification('Alertas Ativados!', {
                body: 'Você receberá notificações quando suas moedas monitoradas atingirem os valores definidos.',
                icon: '/favicon.ico',
                tag: 'alert-enabled'
            });
        }
    };

    const showAlert = (alert) => {
        const currency = currencies.find(c => c.code === alert.currencyCode);
        if (!currency) return;

        const message = `🚨 ${currency.name} (${currency.code}) atingiu ${currency.rate.toFixed(4)} - Limite: ${alert.threshold}`;

        // Notificação do sistema
        if (notificationPermission === 'granted') {
            try {
                new Notification('Alerta de Moeda!', {
                    body: message,
                    icon: '/favicon.ico',
                    requireInteraction: true,
                    tag: `alert-${currency.code}-${Date.now()}` // Tag única para evitar duplicatas
                });
            } catch (error) {
                console.error('Erro ao criar notificação:', error);
            }
        }

        // Snackbar/Toast
        setAlertMessage(message);
        setOpenAlert(true);
    };

    const handleAddAlert = () => {
        if (!selectedCurrency || !threshold) {
            alert('Por favor, selecione uma moeda e defina um valor limite.');
            return;
        }

        const currency = currencies.find(c => c.code === selectedCurrency);
        if (!currency) return;

        const newAlert = {
            id: Date.now() + Math.random(), // ID mais único
            currencyCode: selectedCurrency,
            currencyName: currency.name,
            threshold: parseFloat(threshold),
            createdAt: new Date().toISOString()
        };

        setActiveAlerts(prev => {
            const updated = [...prev, newAlert];
            console.log('Adding new alert, updated alerts:', updated);
            return updated;
        });

        setSelectedCurrency('');
        setThreshold('');

        // Feedback visual
        if (notificationPermission === 'granted') {
            new Notification('Alerta Configurado!', {
                body: `Monitorando ${currency.name} (${currency.code}) abaixo de ${threshold}`,
                icon: '/favicon.ico'
            });
        }
    };

    const handleRemoveAlert = (alertId) => {
        setActiveAlerts(prev => {
            const updated = prev.filter(alert => alert.id !== alertId);
            console.log('Removing alert, updated alerts:', updated);
            return updated;
        });
    };

    const handleForceAlertChange = (event) => {
        setForceAlert(event.target.checked);
        if (event.target.checked && selectedCurrency && threshold) {
            const currency = currencies.find(c => c.code === selectedCurrency);
            if (currency) {
                const testAlert = {
                    currencyCode: selectedCurrency,
                    currencyName: currency.name,
                    threshold: parseFloat(threshold),
                    currentRate: currency.rate
                };
                showAlert(testAlert);
            }
        }
    };

    const handleCloseAlert = () => {
        setOpenAlert(false);
        setForceAlert(false);
    };

    const getCurrentRate = (currencyCode) => {
        const currency = currencies.find(c => c.code === currencyCode);
        return currency ? currency.rate.toFixed(4) : 'N/A';
    };

    const getAlertStatus = (alert) => {
        const currency = currencies.find(c => c.code === alert.currencyCode);
        if (!currency) return 'currency-not-found';

        if (currency.rate <= alert.threshold) {
            return 'alert-triggered';
        }
        return 'alert-active';
    };

    if (!hasLoaded) {
        return (
            <Paper elevation={2} sx={{ padding: 3, marginTop: 4, textAlign: 'center' }}>
                <Typography>Carregando alertas...</Typography>
            </Paper>
        );
    }

    return (
        <Paper elevation={2} sx={{ padding: 3, marginTop: 4 }}>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <NotificationsActive color="primary" />
                Alertas de Moeda
            </Typography>

            {/* Configuração de Novo Alerta */}
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center', mb: 3 }}>
                <TextField
                    select
                    label="Moeda para Monitorar"
                    value={selectedCurrency}
                    onChange={(e) => setSelectedCurrency(e.target.value)}
                    sx={{ minWidth: 200 }}
                    SelectProps={{ native: true }}
                >
                    <option value=""> </option>
                    {currencies.map((currency) => (
                        <option key={currency.code} value={currency.code}>
                            {currency.name} ({currency.code}) - {currency.rate.toFixed(4)}
                        </option>
                    ))}
                </TextField>

                <TextField
                    label="Valor Limite"
                    type="number"
                    value={threshold}
                    onChange={(e) => setThreshold(e.target.value)}
                    placeholder="Ex: 1.2"
                    sx={{ minWidth: 120 }}
                    helperText="Notificar quando ficar igual ou abaixo"
                />

                <Button
                    variant="contained"
                    onClick={handleAddAlert}
                    disabled={!selectedCurrency || !threshold}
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

            {/* Indicador de Permissão de Notificação */}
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

            {/* Alertas Ativos */}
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
                                                    {alert.currencyName} ({alert.currencyCode})
                                                </Typography>
                                                <Typography variant="body2" color="text.secondary">
                                                    Alerta abaixo de: <strong>{alert.threshold}</strong>
                                                </Typography>
                                                <Typography
                                                    variant="caption"
                                                    color={status === 'alert-triggered' ? 'error' : 'text.secondary'}
                                                    fontWeight={status === 'alert-triggered' ? 'bold' : 'normal'}
                                                >
                                                    Valor atual: {getCurrentRate(alert.currencyCode)}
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
                    Nenhum alerta configurado. Adicione um alerta para monitorar suas moedas.
                </Alert>
            )}

            {/* Snackbar de Notificação Melhorado */}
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
                        🚨 Alerta de Moeda!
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
                                // Opcional: abrir configurações de alertas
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

export default CurrencyAlert;