import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "motion/react";
import { CheckCircle2, MapPin, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { EmptyState, PageHeader } from "@/components/shared/Primitives";
import { useAuth } from "@/store/auth";
import {
  type SavedAddress,
  addSavedAddress,
  deleteSavedAddress,
  fetchSavedAddresses,
  setDefaultAddress,
  updateSavedAddress,
} from "@/lib/api";

export const Route = createFileRoute("/_shop/addresses")({
  head: () => ({
    meta: [
      { title: "Saved Addresses — PINDI CRUST" },
      {
        name: "description",
        content:
          "Manage your saved delivery addresses for faster checkout with PINDI CRUST.",
      },
      { property: "og:title", content: "Saved Addresses — PINDI CRUST" },
      {
        property: "og:description",
        content: "Add, edit or remove your PINDI CRUST delivery addresses.",
      },
    ],
  }),
  component: AddressesPage,
});

const schema = z.object({
  label: z.string().trim().min(2, "Give this address a label"),
  line: z.string().trim().min(8, "Enter a full address"),
});
type FormValues = z.infer<typeof schema>;

function AddressesPage() {
  const { userId, isLoading, profileUnavailable } = useAuth();

  if (isLoading)
    return (
      <p className="p-6 text-center" role="status">
        Loading saved addresses…
      </p>
    );
  if (profileUnavailable) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        <EmptyState
          icon={<MapPin className="size-7" />}
          title="Saved addresses unavailable"
          description="Your account profile could not be loaded."
          action={
            <Button variant="outline" onClick={() => window.location.reload()}>
              Retry
            </Button>
          }
        />
      </div>
    );
  }
  if (!userId) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        <EmptyState
          icon={<MapPin className="size-7" />}
          title="Sign in to manage addresses"
          description="Sign in to save delivery addresses for faster checkout."
          action={
            <Button asChild variant="hero">
              <Link to="/login">Sign in</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return <SavedAddresses key={userId} userId={userId} />;
}

function SavedAddresses({ userId }: { userId: string }) {
  const {
    data: addresses = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["saved-addresses", userId],
    queryFn: fetchSavedAddresses,
  });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<SavedAddress | null>(null);
  const busy = useRef(false);
  const [updating, setUpdating] = useState(false);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { label: "", line: "" },
  });
  const isCurrentIdentity = () => useAuth.getState().userId === userId;

  async function changeAddresses(
    write: () => Promise<unknown>,
    confirmed: (rows: SavedAddress[]) => boolean,
    success: string,
    failure: string,
  ) {
    if (busy.current || !isCurrentIdentity()) return false;
    busy.current = true;
    setUpdating(true);
    try {
      await write();
      if (!isCurrentIdentity()) return false;
      const result = await refetch();
      if (!isCurrentIdentity()) return false;
      if (result.isError || !result.data || !confirmed(result.data)) {
        toast.error(failure);
        return false;
      }
      toast.success(success);
      return true;
    } catch {
      if (isCurrentIdentity()) {
        toast.error(failure);
        await refetch();
      }
      return false;
    } finally {
      busy.current = false;
      setUpdating(false);
    }
  }

  const openAdd = () => {
    setEditing(null);
    form.reset({ label: "", line: "" });
    setDialogOpen(true);
  };

  const openEdit = (address: SavedAddress) => {
    setEditing(address);
    form.reset({ label: address.label, line: address.line });
    setDialogOpen(true);
  };

  const onSubmit = async (values: FormValues) => {
    let id = editing?.id;
    const saved = await changeAddresses(
      async () => {
        if (id) await updateSavedAddress(id, values);
        else id = (await addSavedAddress(values)).id;
      },
      (rows) =>
        rows.some(
          (row) =>
            row.id === id &&
            row.label === values.label &&
            row.line === values.line,
        ),
      editing ? "Address updated" : "Address added",
      "We couldn’t confirm the saved address. Check your address list before trying again.",
    );
    if (saved) setDialogOpen(false);
  };

  const setDefault = (id: string) =>
    changeAddresses(
      () => setDefaultAddress(id),
      (rows) =>
        rows.filter((row) => row.isDefault).length === 1 &&
        rows.some((row) => row.id === id && row.isDefault),
      "Default address updated",
      "We couldn’t confirm a new default address.",
    );

  const remove = (id: string) =>
    changeAddresses(
      () => deleteSavedAddress(id),
      (rows) => !rows.some((row) => row.id === id),
      "Address removed",
      "We couldn’t confirm that the address was removed.",
    );

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <PageHeader
        title="Saved Addresses"
        subtitle="Manage where we deliver your hearth-baked favourites."
        action={
          <Dialog
            open={dialogOpen}
            onOpenChange={(open) => {
              if (!busy.current) setDialogOpen(open);
            }}
          >
            <DialogTrigger asChild>
              <Button
                variant="hero"
                size="sm"
                disabled={updating || isLoading || isError}
                onClick={openAdd}
              >
                <Plus className="size-4" /> Add Address
              </Button>
            </DialogTrigger>
            <DialogContent aria-describedby={undefined}>
              <DialogHeader>
                <DialogTitle>
                  {editing ? "Edit Address" : "Add New Address"}
                </DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit(onSubmit)}
                  className="space-y-4"
                >
                  <FormField
                    control={form.control}
                    name="label"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Label</FormLabel>
                        <FormControl>
                          <Input placeholder="Home, Office…" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="line"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Full address</FormLabel>
                        <FormControl>
                          <Input
                            autoComplete="street-address"
                            placeholder="House #, Street, Sector, City"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <DialogFooter>
                    <Button
                      type="submit"
                      variant="hero"
                      className="w-full"
                      disabled={updating}
                    >
                      {editing ? "Save Changes" : "Add Address"}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        }
      />

      {isLoading ? (
        <p
          className="mt-10 text-center text-sm text-muted-foreground"
          role="status"
        >
          Loading saved addresses…
        </p>
      ) : isError ? (
        <div className="mt-10">
          <EmptyState
            icon={<MapPin className="size-7" />}
            title="Saved addresses unavailable"
            description="Your saved addresses could not be loaded."
            action={
              <Button variant="outline" onClick={() => refetch()}>
                Retry
              </Button>
            }
          />
        </div>
      ) : addresses.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            icon={<MapPin className="size-7" />}
            title="No saved addresses yet"
            description="Add a delivery address to speed up your next checkout."
            action={
              <Button variant="hero" disabled={updating} onClick={openAdd}>
                <Plus className="size-4" /> Add Address
              </Button>
            }
          />
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {addresses.map((a, i) => (
            <motion.div
              key={a.id}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
              className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-soft"
            >
              <div className="from-primary-soft flex h-24 items-center justify-center bg-linear-to-br to-surface-container text-primary/40">
                <MapPin className="size-9" strokeWidth={1.25} />
              </div>
              <div className="p-4">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 truncate text-sm font-bold">
                      {a.label}
                      {a.isDefault && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-bold text-primary">
                          <CheckCircle2 className="size-3" /> Default
                        </span>
                      )}
                    </p>
                    <p className="mt-1 text-xs text-pretty text-muted-foreground">
                      {a.line}
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {!a.isDefault && (
                    <Button
                      size="sm"
                      variant="soft"
                      disabled={updating}
                      onClick={() => setDefault(a.id)}
                    >
                      <Star className="size-3.5" /> Set Default
                    </Button>
                  )}
                  <Button
                    size="icon-sm"
                    variant="outline"
                    disabled={updating}
                    aria-label={`Edit ${a.label}`}
                    onClick={() => openEdit(a)}
                  >
                    <Pencil className="size-3.5" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        size="icon-sm"
                        variant="outline"
                        disabled={updating}
                        aria-label={`Delete ${a.label}`}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>
                          Delete this address?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          "{a.label}" will be permanently removed from your
                          saved addresses.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => remove(a.id)}>
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
