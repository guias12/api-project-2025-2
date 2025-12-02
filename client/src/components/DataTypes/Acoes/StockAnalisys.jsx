import React, { useState } from "react";
import {
  Box,
  Button,
  Paper,
  Typography,
  Alert,
  CircularProgress,
  Chip,
  Card,
  CardContent,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Tooltip,
} from "@mui/material";
import { Analytics, Close, Psychology } from "@mui/icons-material";

const StockAnalysis = ({ stocks, selectedStocks }) => {
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [openDialog, setOpenDialog] = useState(false);

  const analyzeStocks = async () => {
    if (!selectedStocks || selectedStocks.length === 0) {
      setError("Selecione pelo menos uma ação para análise");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch("http://localhost:3001/api/analyze-stocks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ symbols: selectedStocks }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erro na análise");
      }

      setAnalysis(data);
      setOpenDialog(true);
    } catch (err) {
      console.error("Analysis error:", err);
      setError(
        err.message ||
          "Erro ao analisar ações. Verifique se o servidor está configurado corretamente."
      );
    } finally {
      setLoading(false);
    }
  };

  const selectedStocksData = stocks.filter((stock) =>
    selectedStocks.includes(stock.symbol)
  );

  return (
    <Paper elevation={2} sx={{ padding: 3, marginTop: 4 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
        <Psychology color="primary" />
        <Typography variant="h6">Análise com IA</Typography>
      </Box>

      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Obtenha uma análise inteligente das ações selecionadas usando DeepSeek
        AI
      </Typography>

      {selectedStocksData.length > 0 && (
        <Box sx={{ mb: 3 }}>
          <Typography variant="subtitle2" gutterBottom>
            Ações selecionadas para análise:
          </Typography>
          <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
            {selectedStocksData.map((stock) => (
              <Chip
                key={stock.symbol}
                label={`${stock.symbol}: R$ ${stock.price.toFixed(2)}`}
                color={stock.changePercent >= 0 ? "success" : "error"}
                variant="outlined"
                size="small"
              />
            ))}
          </Box>
        </Box>
      )}

      <Button
        variant="contained"
        onClick={analyzeStocks}
        disabled={loading || selectedStocks.length === 0}
        startIcon={loading ? <CircularProgress size={20} /> : <Analytics />}
        sx={{ mb: 2 }}
      >
        {loading ? "Analisando..." : "Analisar com IA"}
      </Button>

      {error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      )}

      <Dialog
        open={openDialog}
        onClose={() => setOpenDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Psychology color="primary" />
            Análise de Ações - DeepSeek AI
          </Box>
          <IconButton onClick={() => setOpenDialog(false)}>
            <Close />
          </IconButton>
        </DialogTitle>

        <DialogContent>
          {analysis && (
            <>
              <Box sx={{ mb: 3 }}>
                <Typography
                  variant="subtitle2"
                  color="text.secondary"
                  gutterBottom
                >
                  Ações analisadas em{" "}
                  {new Date(analysis.timestamp).toLocaleString("pt-BR")}:
                </Typography>
                <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                  {analysis.analyzedStocks.map((stock) => (
                    <Chip
                      key={stock.symbol}
                      label={`${stock.symbol}: R$ ${stock.price.toFixed(2)} (${
                        stock.changePercent >= 0 ? "+" : ""
                      }${stock.changePercent.toFixed(2)}%)`}
                      color={stock.changePercent >= 0 ? "success" : "error"}
                      variant="outlined"
                      size="small"
                    />
                  ))}
                </Box>
              </Box>

              <Card variant="outlined">
                <CardContent>
                  <Typography
                    variant="body1"
                    sx={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}
                  >
                    {analysis.analysis}
                  </Typography>
                </CardContent>
              </Card>

              <Alert severity="info" sx={{ mt: 2 }}>
                <Typography variant="caption">
                  Análise gerada por IA - Considere esta como uma opinião
                  informada e não como recomendação de investimento.
                </Typography>
              </Alert>
            </>
          )}
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Fechar</Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
};

export default StockAnalysis;
