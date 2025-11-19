import { Navigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export default function RequireAdmin({ children }: { children: JSX.Element }) {
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    async function checkRole() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return setLoading(false);

      const { data: roleRecord } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .single();

      if (roleRecord?.role === "admin") {
        setIsAdmin(true);
      }

      setLoading(false);
    }

    checkRole();
  }, []);

  if (loading) return <div className="p-8 text-center">Loading...</div>;

  if (!isAdmin) return <Navigate to="/" replace />;

  return children;
}