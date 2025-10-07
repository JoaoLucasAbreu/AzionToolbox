'use client'

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ProviderIcon } from "@/components/ui/provider-icon";
import { Upload, Download, Settings, Eye, Plus, Edit, Cloud } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { ThemeToggle } from "@/components/theme-toggle";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useQuery } from "@tanstack/react-query";
import { getZones } from "src/http/azion/zones/get-zones";
import { cookies } from "next/headers";

interface DNSRecord {
  id: string;
  name: string;
  type: string;
  value: string;
  ttl: number;
  priority?: number;
}

interface CloudConfig {
  firewallId: string;
  applicationId: string;
}

const DNS_PROVIDERS = [
  { value: "azion", label: "Azion Edge DNS" },
  { value: "cloudflare", label: "Cloudflare" },
  { value: "akamai", label: "Akamai Edge DNS" },
  { value: "aws", label: "AWS Route53" },
  { value: "google", label: "Google Cloud DNS" },
  { value: "azure", label: "Microsoft Azure DNS" },
  { value: "digitalocean", label: "DigitalOcean DNS" },
  { value: "gocache", label: "GoCache DNS" },
  { value: "bind", label: "BIND Zone File" },
];

function CloudConfigButton({ record, hasConfig, onSave }: { 
  record: DNSRecord; 
  hasConfig: boolean; 
  onSave: (config: CloudConfig) => void; 
}) {
  const [firewallId, setFirewallId] = useState("");
  const [applicationId, setApplicationId] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const handleSave = () => {
    onSave({ firewallId, applicationId });
    setIsOpen(false);
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button 
          size="sm" 
          variant="outline" 
          className={`h-8 w-8 p-0 shrink-0 ${hasConfig ? 'bg-gradient-to-r from-yellow-400 to-orange-500 border-orange-400 hover:from-yellow-500 hover:to-orange-600' : 'text-muted-foreground'}`}
        >
          <Cloud className="w-3 h-3" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="firewall-id">Firewall ID</Label>
            <Select value={firewallId} onValueChange={setFirewallId}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione um Firewall ID" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="fw-1">Firewall 1</SelectItem>
                <SelectItem value="fw-2">Firewall 2</SelectItem>
                <SelectItem value="fw-3">Firewall 3</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="application-id">Application ID *</Label>
            <Select value={applicationId} onValueChange={setApplicationId}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione um Application ID" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="app-1">Application 1</SelectItem>
                <SelectItem value="app-2">Application 2</SelectItem>
                <SelectItem value="app-3">Application 3</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button 
            onClick={handleSave}
            className="w-full"
            disabled={!applicationId}
          >
            Salvar Configuração
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function DNSImporter() {
  const cookieStore = cookies()

  const [azionToken, setAzionToken] = useState(cookieStore.get("token").value ?? "");
  const [azionJsonInput, setAzionJsonInput] = useState("");
  const [parsedRecords, setParsedRecords] = useState<DNSRecord[]>([]);
  const [isValidAzionJson, setIsValidAzionJson] = useState(false);
  const [zoneId, setZoneId] = useState<number | null>(null);
  const [cloudConfigs, setCloudConfigs] = useState<Record<string, CloudConfig>>({});
  const [editingRecord, setEditingRecord] = useState<DNSRecord | null>(null);
  const { toast } = useToast();

  // const { data: zones, isLoading, error } = useQuery({
  //   queryKey: ["zones", zoneId],
  //   queryFn: () => getZones(zoneId),
  //   enabled: !!zoneId, 
  // });

  const handleSetAzionToken = (value: string) => {
    cookieStore.set('token', value)
    setAzionToken(value)
  }

  const { data: zones, isLoading, error } = useQuery({
    queryKey: ["zones"],
    queryFn: getZones,
  });

  console.log(zones)

  const validateAndParseAzionJson = (jsonString: string) => {
    try {
      const data = JSON.parse(jsonString);
      
      // Validate Azion DNS format
      if (!data.records || !Array.isArray(data.records)) {
        return { isValid: false, records: [] };
      }

      const records: DNSRecord[] = data.records.map((record: any, index: number) => {
        if (!record.record_type || !record.entry || !record.answers_list) {
          throw new Error("Formato inválido");
        }
        
        // Validar se entry termina com ponto
        if (record.entry.endsWith('.')) {
          throw new Error("Entries não podem terminar com ponto");
        }
        
        return {
          id: `azion-${index}`,
          name: record.entry,
          type: record.record_type,
          value: Array.isArray(record.answers_list) ? record.answers_list[0] : record.answers_list,
          ttl: record.ttl || 300,
          priority: record.weight,
        };
      });

      return { isValid: true, records };
    } catch (error) {
      return { isValid: false, records: [] };
    }
  };

  const handleJsonChange = (value: string) => {
    setAzionJsonInput(value);
    
    if (!value.trim()) {
      setIsValidAzionJson(false);
      setParsedRecords([]);
      return;
    }

    const { isValid, records } = validateAndParseAzionJson(value);
    setIsValidAzionJson(isValid);
    
    if (isValid) {
      setParsedRecords(records);
      toast({
        title: "JSON Válido",
        description: `${records.length} registros DNS detectados.`,
      });
    }
  };


  const addToAzion = async (record: DNSRecord) => {
    if (!azionToken) {
      toast({
        title: "Token necessário",
        description: "Por favor, configure seu token da Azion antes de adicionar registros.",
        variant: "destructive",
      });
      return;
    }

    if (!zoneId) {
      toast({
        title: "Zone ID necessário",
        description: "Por favor, informe o Zone ID antes de adicionar registros.",
        variant: "destructive",
      });
      return;
    }

    // Simulate API call with zone ID
    toast({
      title: "Registro adicionado",
      description: `Registro ${record.name} (${record.type}) foi adicionado à Azion na zona ${zoneId}.`,
    });
  };

  const saveCloudConfig = (recordId: string, config: CloudConfig) => {
    if (!config.applicationId) {
      toast({
        title: "Application ID obrigatório",
        description: "Por favor, informe o Application ID.",
        variant: "destructive",
      });
      return;
    }

    setCloudConfigs(prev => ({ ...prev, [recordId]: config }));
    toast({
      title: "Configuração salva",
      description: "Configuração de firewall e application salva com sucesso.",
    });
  };

  const editRecord = (record: DNSRecord) => {
    setEditingRecord(record);
  };

  const saveEditedRecord = (editedRecord: DNSRecord) => {
    setParsedRecords(prev => 
      prev.map(record => 
        record.id === editedRecord.id ? editedRecord : record
      )
    );
    setEditingRecord(null);
    toast({
      title: "Registro editado",
      description: "Registro foi editado com sucesso.",
    });
  };

  return (
    <div className="min-h-screen bg-gradient-secondary p-3 sm:p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6">
        {/* Header */}
        <div className="text-center animate-fade-in">
          <div className="flex justify-center items-center gap-4 mb-4">
            <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold gradient-hero bg-clip-text text-transparent">
              DNS Zone Importer
            </h1>
            <ThemeToggle />
          </div>
          <p className="text-muted-foreground text-sm sm:text-base md:text-lg max-w-2xl mx-auto px-4">
            Importe e converta zonas DNS para o formato da API Azion
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:gap-6 max-w-3xl mx-auto justify-center">
          {/* Configuration Panel */}
          <div className="space-y-4 sm:space-y-6 animate-slide-up order-1">
            {/* Azion Token */}
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="w-5 h-5 text-primary" />
                  Configuração Azion
                </CardTitle>
                <CardDescription>
                  Configure seu token de autenticação da Azion
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Label htmlFor="azion-token">Token da API Azion</Label>
                  <Input
                    id="azion-token"
                    type="password"
                    placeholder="Digite seu token da Azion..."
                    value={azionToken}
                    onChange={(e) => handleSetAzionToken(e.target.value)}
                    className="font-mono"
                  />
                </div>
              </CardContent>
            </Card>

            {/* JSON Input */}
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="w-5 h-5 text-primary" />
                  JSON DNS da Azion
                </CardTitle>
                <CardDescription>
                  Cole o JSON no formato específico da API da Azion
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="azion-json">JSON da Azion</Label>
                    <Textarea
                      id="azion-json"
                      placeholder={
                      JSON.stringify({
                        "records": [
                          {
                            "record_type": "A",
                            "entry": "example.com",
                            "answers_list": ["192.0.2.1"],
                            "ttl": 300
                          }
                        ]
                      }, null, 2)}value={azionJsonInput}
                      onChange={(e) => handleJsonChange(e.target.value)}
                      className="min-h-[200px] font-mono text-sm placeholder:pl-4"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    {isValidAzionJson ? (
                      <Badge variant="default" className="bg-success text-success-foreground">
                        JSON Válido
                      </Badge>
                    ) : azionJsonInput.trim() ? (
                      <Badge variant="destructive">
                        Formato Inválido
                      </Badge>
                    ) : null}
                  </div>

                  <Button 
                    onClick={() => {
                      toast({
                        title: "JSON Processado",
                        description: "Registros prontos para revisão.",
                      });
                    }}
                    className="w-full gradient-primary text-white shadow-glow"
                    disabled={!isValidAzionJson}
                  >
                    <Eye className="w-4 h-4 mr-2" />
                    Processar JSON
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Results Panel */}
          <div className="space-y-4 sm:space-y-6 animate-slide-up order-2" style={{ animationDelay: "0.2s" }}>
            {/* Parsed Records */}
              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Download className="w-5 h-5 text-primary" />
                    Registros Parseados ({parsedRecords.length})
                  </CardTitle>
                  <CardDescription>
                    Revise os registros antes de adicionar à Azion
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Input
                        id="zone-id"
                        placeholder="ID da Zona"
                        value={zoneId}
                        type="number"
                        onChange={(e) => setZoneId(Number(e.target.value))}
                        className="font-mono"
                      />
                    </div>
                    <div className="space-y-3 max-h-[400px] overflow-y-auto">
                      {parsedRecords.map((record) => (
                      <div
                        key={record.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between p-3 bg-secondary rounded-lg border animate-scale-in gap-3 sm:gap-2"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <Badge variant="outline" className="text-xs shrink-0">
                              {record.type}
                            </Badge>
                            <span className="font-medium text-sm break-all">
                              {record.name}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground break-all">
                            {record.value} • TTL: {record.ttl}
                          </p>
                        </div>
                        <div className="flex gap-2 sm:gap-1 sm:ml-2 justify-end">
                          <CloudConfigButton 
                            record={record} 
                            hasConfig={!!cloudConfigs[record.id]}
                            onSave={(config) => saveCloudConfig(record.id, config)}
                          />
                          <Button 
                            size="sm" 
                            variant="outline" 
                            className="h-8 w-8 p-0 shrink-0"
                            onClick={() => editRecord(record)}
                          >
                            <Edit className="w-3 h-3" />
                          </Button>
                          <Button 
                            size="sm" 
                            disabled={!azionToken}
                            onClick={() => addToAzion(record)}
                            className="h-8 w-8 p-0 bg-success hover:bg-success/90 shrink-0"
                          >
                            <Plus className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

            {/* Send to Azion */}
            {/* {parsedRecords.length > 0 && (
              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Settings className="w-5 h-5 text-primary" />
                    Enviar para Azion
                  </CardTitle>
                  <CardDescription>
                    Configurar e enviar registros para a API da Azion
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button 
                    className="w-full gradient-primary text-white"
                    disabled={!azionToken}
                    onClick={() => {
                      toast({
                        title: "Enviando para Azion",
                        description: "Registros sendo enviados para a API da Azion...",
                      });
                    }}
                  >
                    Enviar para Azion
                  </Button>
                </CardContent>
              </Card>
            )} */}
          </div>
        </div>
      </div>

      {/* Edit Record Dialog */}
      <Dialog open={!!editingRecord} onOpenChange={() => setEditingRecord(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Registro DNS</DialogTitle>
          </DialogHeader>
          {editingRecord && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Nome</Label>
                <Input
                  id="edit-name"
                  value={editingRecord.name}
                  onChange={(e) => setEditingRecord({...editingRecord, name: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-type">Tipo</Label>
                <Select value={editingRecord.type} onValueChange={(value) => setEditingRecord({...editingRecord, type: value})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="A">A</SelectItem>
                    <SelectItem value="AAAA">AAAA</SelectItem>
                    <SelectItem value="CNAME">CNAME</SelectItem>
                    <SelectItem value="MX">MX</SelectItem>
                    <SelectItem value="TXT">TXT</SelectItem>
                    <SelectItem value="NS">NS</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-value">Valor</Label>
                <Input
                  id="edit-value"
                  value={editingRecord.value}
                  onChange={(e) => setEditingRecord({...editingRecord, value: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-ttl">TTL</Label>
                <Input
                  id="edit-ttl"
                  type="number"
                  value={editingRecord.ttl}
                  onChange={(e) => setEditingRecord({...editingRecord, ttl: parseInt(e.target.value) || 300})}
                />
              </div>
              <Button 
                onClick={() => saveEditedRecord(editingRecord)}
                className="w-full"
              >
                Salvar Alterações
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}